export type PanZoom = { zoomBy(factor: number): void; reset(): void };

const MIN = 1;
const MAX = 12;

/** Drag to pan, ctrl/cmd + wheel or pinch-zoom (trackpads send ctrl+wheel) around the cursor, double-click to reset. */
export function createPanZoom(stage: HTMLElement, content: HTMLElement): PanZoom {
  let s = 1;
  let x = 0;
  let y = 0;

  const apply = () => {
    content.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    // at 1x let a vertical swipe scroll the page; once zoomed, drags pan the board
    stage.style.touchAction = s > 1 ? 'none' : 'pan-y';
  };
  const clamp = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    x = Math.min(0, Math.max(w - w * s, x));
    y = Math.min(0, Math.max(h - h * s, y));
  };
  const zoomAt = (factor: number, cx: number, cy: number) => {
    const next = Math.min(MAX, Math.max(MIN, s * factor));
    const k = next / s;
    x = cx - (cx - x) * k;
    y = cy - (cy - y) * k;
    s = next;
    clamp();
    apply();
  };

  stage.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return; // plain scroll keeps scrolling the page
      e.preventDefault();
      const r = stage.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX - r.left, e.clientY - r.top);
    },
    { passive: false },
  );

  let drag: { id: number; sx: number; sy: number; ox: number; oy: number } | null = null;
  stage.addEventListener('pointerdown', (e) => {
    // the zoom buttons live on the stage; let their clicks through
    if (e.button !== 0 || (e.target as Element).closest('button')) return;
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: x, oy: y };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    x = drag.ox + e.clientX - drag.sx;
    y = drag.oy + e.clientY - drag.sy;
    clamp();
    apply();
  });
  const end = () => (drag = null);
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  const reset = () => {
    s = 1;
    x = 0;
    y = 0;
    apply();
  };
  stage.addEventListener('dblclick', reset);
  apply();

  return {
    zoomBy: (f) => zoomAt(f, stage.clientWidth / 2, stage.clientHeight / 2),
    reset,
  };
}
