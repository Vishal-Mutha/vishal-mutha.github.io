/** One photo or video on the belt (and in the lightbox). */
export type GalleryItem = {
  id: string;
  kind: 'image' | 'video';
  src: string; // belt-sized image, or the video file
  full: string; // large image for the lightbox (the video file for videos)
  poster?: string;
  w: number;
  h: number;
  caption: string;
  title?: string; // project title
  href?: string; // project page
  contain?: boolean; // board renders: show the whole board instead of cropping
};

export type Tile = { item: GalleryItem; ratio: number };

/** Width ÷ height of a brick: the photo's shape, kept between 0.6 and 1.9 so bricks stay brick-shaped. */
export function tileRatio(dim: { w: number; h: number }): number {
  const r = Math.min(1.9, Math.max(0.6, dim.w / dim.h));
  return Math.round(r * 1000) / 1000;
}

/** "03-first-power-up.jpg" → "First power up". Camera names (IMG_2041) give no caption. */
export function captionFromFile(file: string): string {
  const base = file.replace(/\.[^.]+$/, '').replace(/^\d+[-_ ]+/, '');
  if (/^(img|dsc|dscn|pxl|vid|mvimg)[-_ ]?\d+/i.test(base)) return '';
  const words = base.replace(/[-_]+/g, ' ').trim();
  return words ? words[0].toUpperCase() + words.slice(1) : '';
}

/** Fisher–Yates with an injectable random source; returns a new array. */
export function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Length in px of a row at row height `rowH`. */
export function rowLength(row: Tile[], rowH: number, gap: number): number {
  return row.reduce((s, t) => s + t.ratio * rowH + gap, 0);
}

function padRow(row: Tile[], minWidth: number, rowH: number, gap: number): Tile[] {
  if (row.length === 0) return [];
  const out = [...row];
  let len = rowLength(out, rowH, gap);
  for (let i = 0; len < minWidth; i++) {
    const t = row[i % row.length];
    out.push(t);
    len += t.ratio * rowH + gap;
  }
  return out;
}

/**
 * Split items alternately into two rows, then repeat each row until it's at least `minWidth` long
 * (so one loop period always covers the screen). `uniqueA`/`uniqueB` = how many leading tiles are real.
 */
export function buildRows(
  items: GalleryItem[],
  opts: { rowH: number; gap: number; minWidth: number },
): { a: Tile[]; b: Tile[]; uniqueA: number; uniqueB: number } {
  if (items.length === 0) return { a: [], b: [], uniqueA: 0, uniqueB: 0 };
  const tiles = items.map((item) => ({ item, ratio: tileRatio(item) }));
  const a = tiles.filter((_, i) => i % 2 === 0);
  const b = tiles.length === 1 ? a : tiles.filter((_, i) => i % 2 === 1);
  return {
    a: padRow(a, opts.minWidth, opts.rowH, opts.gap),
    b: padRow(b, opts.minWidth, opts.rowH, opts.gap),
    uniqueA: a.length,
    uniqueB: b.length,
  };
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A brick. A button, because clicking opens the photo; `i` indexes the lightbox list. */
export function tileHTML(item: GalleryItem, i: number, ratio: number, copy = false): string {
  const hidden = copy ? ' data-copy aria-hidden="true" tabindex="-1"' : '';
  const text = item.caption || 'Photo';
  const label = esc(item.title ? `${item.title}: ${text}` : text);
  const cls = item.contain ? 'tile tile--contain' : 'tile';
  const media =
    item.kind === 'video'
      ? `<video class="tile__media" src="${esc(item.src)}" muted loop playsinline preload="none"${
          item.poster ? ` poster="${esc(item.poster)}"` : ''
        }></video><span class="tile__play" aria-hidden="true"></span>`
      : `<img class="tile__media" src="${esc(item.src)}" alt="" loading="lazy" decoding="async">`;
  return `<button type="button" class="${cls}" data-tile data-i="${i}" style="--r:${ratio}" aria-label="${label}"${hidden}>${media}</button>`;
}

/** A belt track: the padded row, then a duplicate for the seamless loop. */
export function trackHTML(row: Tile[], unique: number, order: string[]): string {
  const idx = (t: Tile) => order.indexOf(t.item.id);
  return (
    row.map((t, k) => tileHTML(t.item, idx(t), t.ratio, k >= unique)).join('') +
    row.map((t) => tileHTML(t.item, idx(t), t.ratio, true)).join('')
  );
}
