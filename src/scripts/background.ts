/** Tiny pointer parallax (max 8px) on the background field. Off for reduced motion and touch. */
export function initBackground(): void {
  const field = document.querySelector<HTMLElement>('.bg__field');
  if (!field) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!matchMedia('(pointer: fine)').matches) return;

  const MAX = 8;
  let frame = 0;
  let x = 0;
  let y = 0;
  addEventListener(
    'pointermove',
    (e) => {
      x = (e.clientX / innerWidth - 0.5) * -2 * MAX;
      y = (e.clientY / innerHeight - 0.5) * -2 * MAX;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        field.style.setProperty('--px', `${x.toFixed(1)}px`);
        field.style.setProperty('--py', `${y.toFixed(1)}px`);
        frame = 0;
      });
    },
    { passive: true },
  );
}
