import { createPanZoom } from './panzoom';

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

/** Resolves true if every source answers OK. KiCanvas swallows fetch errors, so check first. */
async function sourcesReachable(urls: string[]): Promise<boolean> {
  try {
    const res = await Promise.all(urls.map((u) => fetch(u, { method: 'HEAD' })));
    return res.every((r) => r.ok);
  } catch {
    return false;
  }
}

function initViewer(root: HTMLElement): void {
  const stage = root.querySelector<HTMLElement>('[data-stage]');
  const content = root.querySelector<HTMLElement>('.kv__content');
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const tablist = root.querySelector<HTMLElement>('[role="tablist"]');
  const hint = root.querySelector<HTMLElement>('.kv__hint');
  const liveHost = root.querySelector<HTMLElement>('[data-live-host]')!;
  const note = root.querySelector<HTMLElement>('.kv__note')!;
  const start = root.querySelector<HTMLElement>('[data-start]');
  const liveButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-live]')];
  const back = root.querySelector<HTMLButtonElement>('[data-back]')!;
  const zoomButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-zoom]')];
  const sources: string[] = JSON.parse(root.dataset.sources ?? '[]');

  const pz = stage && content ? createPanZoom(stage, content) : null;

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      for (const t of tabs) t.setAttribute('aria-selected', String(t === tab));
      content?.querySelectorAll<HTMLImageElement>('img').forEach((img) => (img.hidden = img.dataset.view !== tab.dataset.view));
      pz?.reset();
    });
  }
  for (const b of zoomButtons) {
    b.addEventListener('click', () => {
      if (b.dataset.zoom === 'in') pz?.zoomBy(1.4);
      else if (b.dataset.zoom === 'out') pz?.zoomBy(1 / 1.4);
      else pz?.reset();
    });
  }

  const showSnapshot = (message?: string) => {
    liveHost.hidden = true;
    liveHost.replaceChildren();
    back.hidden = true;
    if (stage) {
      stage.hidden = false;
      if (tablist) tablist.hidden = false;
      if (hint) hint.hidden = false;
      zoomButtons.forEach((z) => (z.hidden = false));
      liveButtons.forEach((b) => (b.hidden = false));
    } else {
      // live-only board: nothing to fall back to, so say so plainly
      start?.replaceChildren(
        Object.assign(document.createElement('span'), { className: 'refdes', textContent: 'NC' }),
        Object.assign(document.createElement('h3'), { textContent: "Board files couldn't be loaded" }),
        Object.assign(document.createElement('p'), { textContent: 'The files for this board are not reachable on GitHub right now.' }),
      );
      start?.classList.add('kv__unavailable');
      if (start) start.hidden = false;
    }
    note.hidden = !message;
    note.textContent = message ?? '';
  };

  const fail = () =>
    showSnapshot(stage ? "The interactive viewer couldn't load this board, so you're seeing the exported snapshot." : undefined);

  async function openLive() {
    note.hidden = true;
    liveButtons.forEach((b) => (b.hidden = true));
    if (stage) {
      stage.hidden = true;
      if (tablist) tablist.hidden = true;
      if (hint) hint.hidden = true;
      zoomButtons.forEach((z) => (z.hidden = true));
      back.hidden = false;
    }
    if (start) start.hidden = true;
    liveHost.hidden = false;

    const embed = document.createElement('kicanvas-embed');
    embed.setAttribute('controls', 'basic');
    embed.setAttribute('controlslist', 'nodownload');
    for (const src of sources) {
      const s = document.createElement('kicanvas-source');
      s.setAttribute('src', src);
      embed.append(s);
    }
    liveHost.replaceChildren(embed);

    const [ok] = await Promise.all([sourcesReachable(sources), loadKiCanvas().catch(() => undefined)]);
    if (!ok || !customElements.get('kicanvas-embed')) return fail();

    const started = performance.now();
    const check = () => {
      if (liveHost.hidden) return; // user went back
      if (embed.shadowRoot && findRenderedCanvas(embed.shadowRoot)) return;
      if (performance.now() - started > LIVE_TIMEOUT_MS) return fail();
      setTimeout(check, 400);
    };
    check();
  }

  liveButtons.forEach((b) => b.addEventListener('click', openLive));
  back.addEventListener('click', () => showSnapshot());
}

export function initKicadViewers(): void {
  document.querySelectorAll<HTMLElement>('[data-kv]').forEach((el) => {
    if (el.dataset.kvReady) return;
    el.dataset.kvReady = '1';
    initViewer(el);
  });
}
