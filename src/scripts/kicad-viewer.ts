import { createPanZoom, type PanZoom } from './panzoom';

const LIVE_TIMEOUT_MS = 8000;
let kicanvasLoading: Promise<void> | null = null;

function loadKiCanvas(): Promise<void> {
  kicanvasLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.type = 'module';
    s.src = '/vendor/kicanvas.js';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('kicanvas.js failed to load'));
    document.head.append(s);
  });
  return kicanvasLoading;
}

/** KiCanvas nests its canvas inside several shadow roots. */
function findRenderedCanvas(root: Element | ShadowRoot): HTMLCanvasElement | null {
  for (const el of root.querySelectorAll('*')) {
    if (el instanceof HTMLCanvasElement && el.width > 0 && el.height > 0) return el;
    if (el.shadowRoot) {
      const found = findRenderedCanvas(el.shadowRoot);
      if (found) return found;
    }
  }
  return null;
}

/** KiCanvas swallows fetch errors, so check the files are reachable first. */
async function sourcesReachable(urls: string[]): Promise<boolean> {
  try {
    const res = await Promise.all(urls.map((u) => fetch(u, { method: 'HEAD' })));
    return res.every((r) => r.ok);
  } catch {
    return false;
  }
}

/** A list of pressable buttons where exactly one is on; `show(i)` reveals the matching image. */
function pickOne(buttons: HTMLButtonElement[], key: string, imgs: HTMLElement[], imgKey: string, onPick: () => void) {
  for (const b of buttons) {
    b.addEventListener('click', () => {
      for (const o of buttons) o.setAttribute('aria-pressed', String(o === b));
      for (const img of imgs) img.hidden = img.dataset[imgKey] !== b.dataset[key];
      onPick();
    });
  }
}

function initPcb(panel: HTMLElement, root: HTMLElement, pz: PanZoom | null) {
  const presets: Record<string, string[]> = JSON.parse(root.dataset.presets ?? '{}');
  const boxes = [...panel.querySelectorAll<HTMLInputElement>('[data-layer]')];
  const imgs = [...panel.querySelectorAll<HTMLImageElement>('[data-layer-img]')];
  const presetButtons = [...panel.querySelectorAll<HTMLButtonElement>('[data-preset]')];
  const flip = panel.querySelector<HTMLInputElement>('[data-flip]');
  const stack = panel.querySelector<HTMLElement>('[data-board-stack]');

  const render = () => {
    const on = new Set(boxes.filter((b) => b.checked).map((b) => b.dataset.layer));
    const flipped = Boolean(flip?.checked);
    imgs.forEach((img, i) => {
      img.hidden = !on.has(img.dataset.layerImg);
      // seen from below, the bottom layers sit on top
      img.style.zIndex = String(flipped ? imgs.length - i : i + 1);
    });
    stack?.classList.toggle('is-flipped', flipped);
  };
  const clearPreset = () => presetButtons.forEach((b) => b.setAttribute('aria-pressed', 'false'));

  for (const b of presetButtons) {
    b.addEventListener('click', () => {
      const on = new Set(presets[b.dataset.preset!] ?? []);
      boxes.forEach((box) => (box.checked = on.has(box.dataset.layer!)));
      presetButtons.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      if (flip) flip.checked = b.dataset.preset === 'bottom';
      render();
      pz?.reset();
    });
  }
  boxes.forEach((box) => box.addEventListener('change', () => (clearPreset(), render())));
  flip?.addEventListener('change', render);
}

function initViewer(root: HTMLElement): void {
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
  const liveHost = root.querySelector<HTMLElement>('[data-live-host]')!;
  const note = root.querySelector<HTMLElement>('.kv__note')!;
  const hint = root.querySelector<HTMLElement>('.kv__hint');
  const back = root.querySelector<HTMLButtonElement>('[data-back]')!;
  const barLive = root.querySelector<HTMLButtonElement>('.kv__bar [data-live]');
  const liveSources: Record<string, string[]> = JSON.parse(root.dataset.liveSources ?? '{}');

  const zooms = new Map<HTMLElement, PanZoom>();
  for (const panel of panels) {
    const stage = panel.querySelector<HTMLElement>('[data-stage]');
    const content = stage?.querySelector<HTMLElement>('.kv__content');
    const pz = stage && content ? createPanZoom(stage, content) : null;
    if (pz) zooms.set(panel, pz);
    panel.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach((b) =>
      b.addEventListener('click', () => {
        if (b.dataset.zoom === 'in') pz?.zoomBy(1.4);
        else if (b.dataset.zoom === 'out') pz?.zoomBy(1 / 1.4);
        else pz?.reset();
      }),
    );
    const reset = () => pz?.reset();
    pickOne([...panel.querySelectorAll<HTMLButtonElement>('[data-sheet]')], 'sheet', [...panel.querySelectorAll<HTMLElement>('[data-sheet-img]')], 'sheetImg', reset);
    pickOne([...panel.querySelectorAll<HTMLButtonElement>('[data-render]')], 'render', [...panel.querySelectorAll<HTMLElement>('[data-render-img]')], 'renderImg', reset);
    if (panel.dataset.panel === 'pcb') initPcb(panel, root, pz);
  }

  const current = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true')?.dataset.view ?? 'sch';
  const updateLiveButton = () => {
    if (barLive) barLive.hidden = !liveHost.hidden || !(liveSources[current()]?.length);
  };

  const select = (tab: HTMLButtonElement) => {
    if (!liveHost.hidden) closeLive();
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    }
    for (const p of panels) p.hidden = p.dataset.panel !== tab.dataset.view;
    const panel = panels.find((p) => !p.hidden);
    if (panel) zooms.get(panel)?.reset();
    if (hint) hint.hidden = !panel?.querySelector('[data-stage]');
    updateLiveButton();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const next = tabs[(i + d + tabs.length) % tabs.length];
      next.focus();
      select(next);
    });
  });

  function closeLive(message?: string) {
    liveHost.hidden = true;
    liveHost.replaceChildren();
    back.hidden = true;
    const view = current();
    for (const p of panels) p.hidden = p.dataset.panel !== view;
    const panel = panels.find((p) => !p.hidden);
    const start = panel?.querySelector<HTMLElement>('[data-start]');
    if (start && message) {
      start.replaceChildren(
        Object.assign(document.createElement('p'), { className: 'hand', textContent: 'hmm, that didn’t work' }),
        Object.assign(document.createElement('h3'), { textContent: "The board files couldn't be loaded" }),
        Object.assign(document.createElement('p'), { textContent: "GitHub didn't hand over the files just now. Try again in a bit." }),
      );
    }
    if (hint) hint.hidden = !panel?.querySelector('[data-stage]');
    note.hidden = !message || Boolean(start);
    note.textContent = message ?? '';
    updateLiveButton();
  }

  async function openLive() {
    const view = current();
    const sources = liveSources[view] ?? [];
    if (!sources.length) return;
    note.hidden = true;
    for (const p of panels) p.hidden = true;
    if (hint) hint.hidden = true;
    liveHost.hidden = false;
    back.hidden = false;
    updateLiveButton();

    const embed = document.createElement('kicanvas-embed');
    embed.setAttribute('controls', 'full');
    embed.setAttribute('controlslist', 'nodownload');
    for (const src of sources) {
      const s = document.createElement('kicanvas-source');
      s.setAttribute('src', src);
      embed.append(s);
    }
    liveHost.replaceChildren(embed);

    const fail = () =>
      closeLive("The interactive viewer couldn't load this board, so you're back on the quick view.");
    const [ok] = await Promise.all([sourcesReachable(sources), loadKiCanvas().catch(() => undefined)]);
    if (liveHost.hidden || !liveHost.contains(embed)) return; // closed meanwhile
    if (!ok || !customElements.get('kicanvas-embed')) return fail();

    const started = performance.now();
    const check = () => {
      if (liveHost.hidden || !liveHost.contains(embed)) return;
      if (embed.shadowRoot && findRenderedCanvas(embed.shadowRoot)) return;
      if (performance.now() - started > LIVE_TIMEOUT_MS) return fail();
      setTimeout(check, 400);
    };
    check();
  }

  root.querySelectorAll<HTMLButtonElement>('[data-live]').forEach((b) => b.addEventListener('click', openLive));
  back.addEventListener('click', () => closeLive());
  if (tabs[0]) select(tabs[0]);
}

export function initKicadViewers(): void {
  document.querySelectorAll<HTMLElement>('[data-kv]').forEach((el) => {
    if (el.dataset.kvReady) return;
    el.dataset.kvReady = '1';
    initViewer(el);
  });
}
