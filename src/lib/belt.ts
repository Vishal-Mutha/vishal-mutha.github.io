export type BeltItem = {
  slug: string;
  title: string;
  type: string;
  coverSrc: string;
  video?: { src: string; poster?: string };
};

function padCyclic<T>(row: T[], min: number): T[] {
  if (row.length === 0) return [];
  const out = [...row];
  for (let i = 0; out.length < min; i++) out.push(row[i % row.length]);
  return out;
}

/**
 * Alternate items into two rows, then repeat each row until it has at least `minPerRow` tiles.
 * 12 tiles × 316px covers a 2560px-wide screen plus row B's half-tile offset.
 * `uniqueA`/`uniqueB` say how many leading tiles are real; the rest are padding repeats.
 */
export function buildBeltRows(
  items: BeltItem[],
  minPerRow = 12,
): { rowA: BeltItem[]; rowB: BeltItem[]; uniqueA: number; uniqueB: number } {
  if (items.length === 0) return { rowA: [], rowB: [], uniqueA: 0, uniqueB: 0 };
  const a = items.filter((_, i) => i % 2 === 0);
  const b = items.length === 1 ? a : items.filter((_, i) => i % 2 === 1);
  return { rowA: padCyclic(a, minPerRow), rowB: padCyclic(b, minPerRow), uniqueA: a.length, uniqueB: b.length };
}

export const TYPE_LABEL: Record<string, string> = {
  project: 'Project',
  experience: 'Experience',
  achievement: 'Achievement',
};

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** One belt tile. Shared by the server render and the client-side filter so both stay identical. */
export function tileHTML(item: BeltItem, copy = false): string {
  const hidden = copy ? ' data-copy aria-hidden="true" tabindex="-1"' : '';
  const media = item.video
    ? `<video class="tile__media" src="${esc(item.video.src)}" muted loop playsinline preload="none"${
        item.video.poster ? ` poster="${esc(item.video.poster)}"` : ''
      }></video>`
    : `<img class="tile__media" src="${esc(item.coverSrc)}" alt="" loading="lazy" decoding="async" width="560" height="400">`;
  return `<a class="tile" href="/work/${esc(item.slug)}/" data-tile data-type="${esc(item.type)}"${hidden}>${media}<span class="tile__cap"><span class="tile__type">${
    TYPE_LABEL[item.type] ?? item.type
  }</span><span class="tile__title">${esc(item.title)}</span></span></a>`;
}

/** A belt track: the padded row, then a duplicate for the seamless loop. Only the first `unique` tiles are real. */
export function trackHTML(row: BeltItem[], unique: number): string {
  return row.map((item, i) => tileHTML(item, i >= unique)).join('') + row.map((item) => tileHTML(item, true)).join('');
}
