import { buildRows, rowLength, shuffle, trackHTML, type GalleryItem } from '../lib/belt';
import { openLightbox } from './lightbox';

/** Row geometry used to pad rows (at the largest row height), shared with the server render. */
export const BELT = { rowH: 200, gap: 14, minWidth: 3200 };
const SPEED = 36; // px per second at full row height

/** Shuffle the belt on every visit, pause it while a photo is open, play videos only on screen. */
export function initBelt(): void {
  const root = document.querySelector<HTMLElement>('[data-belt]');
  if (!root) return;
  const all: GalleryItem[] = JSON.parse(root.querySelector('[data-belt-items]')?.textContent ?? '[]');
  const items = shuffle(all, Math.random);
  const order = items.map((i) => i.id);
  const { a, b, uniqueA, uniqueB } = buildRows(items, BELT);

  const rows = [
    { el: root.querySelector<HTMLElement>('[data-row="a"] .belt__track')!, row: a, unique: uniqueA, speed: SPEED },
    { el: root.querySelector<HTMLElement>('[data-row="b"] .belt__track')!, row: b, unique: uniqueB, speed: SPEED * 0.82 },
  ];
  for (const r of rows) {
    r.el.innerHTML = trackHTML(r.row, r.unique, order);
    r.el.style.setProperty('--dur', `${Math.round(rowLength(r.row, BELT.rowH, BELT.gap) / r.speed)}s`);
  }
  requestAnimationFrame(() => root.classList.add('is-ready'));

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting && !matchMedia('(prefers-reduced-motion: reduce)').matches) v.play().catch(() => {});
        else v.pause();
      }
    },
    { threshold: 0.25 },
  );
  root.querySelectorAll('video').forEach((v) => io.observe(v));

  root.addEventListener('click', (e) => {
    const tile = (e.target as Element).closest<HTMLElement>('[data-tile]');
    if (!tile) return;
    root.classList.add('is-paused');
    openLightbox(items, Number(tile.dataset.i), () => root.classList.remove('is-paused'));
  });
}
