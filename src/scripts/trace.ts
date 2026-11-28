/**
 * Routes one copper trace through every section via, with 45° jogs between them,
 * then draws it in proportion to scroll and lights each via the trace has reached.
 */
const JOG = 12;
const LIT_LINE = 0.6; // fraction of viewport height

export function initTrace(): void {
  const board = document.querySelector<HTMLElement>('.board');
  const svg = board?.querySelector<SVGSVGElement>('.spine');
  if (!board || !svg) return;
  const track = svg.querySelector<SVGPathElement>('.spine__track')!;
  const trace = svg.querySelector<SVGPathElement>('.spine__trace')!;
  const vias = [...board.querySelectorAll<HTMLElement>('[data-via] .via')];
  if (!vias.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let points: { x: number; y: number }[] = [];

  function route() {
    const b = board!.getBoundingClientRect();
    points = vias.map((v) => {
      const r = v.getBoundingClientRect();
      return { x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top };
    });
    const x0 = points[0].x;
    let d = `M${x0} 0`;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (i > 0) {
        const prev = points[i - 1];
        const mid = prev.y + (p.y - prev.y) * 0.35;
        // 45° jog out and back, like a routed track avoiding a component
        d += ` V${mid} L${p.x + JOG} ${mid + JOG} V${p.y - JOG * 3} L${p.x} ${p.y - JOG * 2}`;
      }
      d += ` V${p.y}`;
    }
    track.setAttribute('d', d);
    trace.setAttribute('d', d);
    update();
  }

  function update() {
    const b = board!.getBoundingClientRect();
    const line = innerHeight * LIT_LINE;
    const last = points[points.length - 1];
    const progress = Math.min(1, Math.max(0, (line - b.top) / (last ? last.y : b.height)));
    if (!reduced) svg!.style.setProperty('--trace-offset', String(1 - progress));
    for (const v of vias) v.classList.toggle('via--lit', v.getBoundingClientRect().top < line);
  }

  let ticking = false;
  addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    },
    { passive: true },
  );
  new ResizeObserver(route).observe(board);
  route();
}
