import { buildBeltRows, tileHTML, type BeltItem } from '../lib/belt';

/** Filter chips rebuild both rows; videos only play while on screen. */
export function initBelt(): void {
  const root = document.querySelector<HTMLElement>('[data-belt]');
  if (!root) return;
  const items: BeltItem[] = JSON.parse(root.querySelector('[data-belt-items]')?.textContent ?? '[]');
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const trackOf = (row: string) => root.querySelector<HTMLElement>(`[data-row="${row}"] .belt__track`)!;

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      }
    },
    { threshold: 0.25 },
  );
  const watchVideos = () => root.querySelectorAll('video').forEach((v) => io.observe(v));

  function render(filter: string) {
    const list = filter === 'all' ? items : items.filter((i) => i.type === filter);
    const { rowA, rowB } = buildBeltRows(list);
    const html = (row: BeltItem[]) => row.map((i) => tileHTML(i)).join('') + row.map((i) => tileHTML(i, true)).join('');
    io.disconnect();
    trackOf('a').innerHTML = html(rowA);
    trackOf('b').innerHTML = html(rowB);
    trackOf('m').innerHTML = list.map((i) => tileHTML(i)).join('');
    watchVideos();
  }

  for (const chip of chips) {
    chip.addEventListener('click', () => {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      render(chip.dataset.filter ?? 'all');
    });
  }
  watchVideos();
}
