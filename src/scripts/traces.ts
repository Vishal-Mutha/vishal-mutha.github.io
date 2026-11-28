/** Draw each copper trace the first time it scrolls into view. */
export function initTraces(): void {
  const traces = document.querySelectorAll<SVGElement>('[data-trace]');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    traces.forEach((t) => t.classList.add('is-drawn'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-drawn');
        io.unobserve(e.target);
      }
    },
    { threshold: 0.2 },
  );
  traces.forEach((t) => io.observe(t));
}
