import { describe, it, expect } from 'vitest';
import { buildRows, captionFromFile, rowLength, shuffle, tileHTML, tileRatio, trackHTML, type GalleryItem } from '../../src/lib/belt';

const mk = (n: number, w = 4, h = 3): GalleryItem[] =>
  Array.from({ length: n }, (_, i) => ({ id: `m${i}`, kind: 'image', src: `/m${i}.webp`, full: `/m${i}-big.webp`, w, h, caption: `photo ${i}` }));

describe('tileRatio', () => {
  it('follows the photo aspect ratio', () => {
    expect(tileRatio({ w: 4, h: 3 })).toBe(1.333);
  });
  it('clamps very tall and very wide photos so bricks stay brick-shaped', () => {
    expect(tileRatio({ w: 1, h: 4 })).toBe(0.6);
    expect(tileRatio({ w: 6, h: 1 })).toBe(1.9);
  });
});

describe('captionFromFile', () => {
  it('turns a file name into a caption', () => {
    expect(captionFromFile('03-first-power-up.jpg')).toBe('First power up');
    expect(captionFromFile('scope_capture_PWM.webp')).toBe('Scope capture PWM');
    expect(captionFromFile('IMG_2041.JPG')).toBe('');
  });
});

describe('shuffle', () => {
  it('keeps every item exactly once', () => {
    const items = mk(10);
    const out = shuffle(items, () => 0.42);
    expect(out).toHaveLength(10);
    expect(new Set(out.map((i) => i.id))).toEqual(new Set(items.map((i) => i.id)));
  });
  it('produces different orders for different random sources', () => {
    let s = 1;
    const seq = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const a = shuffle(mk(10), seq).map((i) => i.id).join();
    const b = shuffle(mk(10), seq).map((i) => i.id).join();
    expect(a).not.toBe(b);
  });
  it('does not modify the input', () => {
    const items = mk(5);
    shuffle(items, Math.random);
    expect(items.map((i) => i.id)).toEqual(['m0', 'm1', 'm2', 'm3', 'm4']);
  });
});

describe('buildRows', () => {
  const opts = { rowH: 180, gap: 14, minWidth: 3000 };
  it('alternates items between the two rows', () => {
    const { a, b, uniqueA, uniqueB } = buildRows(mk(6), opts);
    expect(a.slice(0, uniqueA).map((t) => t.item.id)).toEqual(['m0', 'm2', 'm4']);
    expect(b.slice(0, uniqueB).map((t) => t.item.id)).toEqual(['m1', 'm3', 'm5']);
  });
  it('repeats each row until it is at least minWidth long', () => {
    const { a, b } = buildRows(mk(3), opts);
    expect(rowLength(a, opts.rowH, opts.gap)).toBeGreaterThanOrEqual(3000);
    expect(rowLength(b, opts.rowH, opts.gap)).toBeGreaterThanOrEqual(3000);
  });
  it('fills both rows from a single item', () => {
    const { a, b, uniqueA, uniqueB } = buildRows(mk(1), opts);
    expect(uniqueA).toBe(1);
    expect(uniqueB).toBe(1);
    expect(a.length).toBeGreaterThan(1);
    expect(b.length).toBeGreaterThan(1);
  });
  it('returns empty rows for no items', () => {
    expect(buildRows([], opts)).toEqual({ a: [], b: [], uniqueA: 0, uniqueB: 0 });
  });
});

describe('tileHTML', () => {
  const item: GalleryItem = { id: 'x', kind: 'image', src: '/x.webp', full: '/x-big.webp', w: 4, h: 3, caption: 'bring <up> & test', title: 'FOC', href: '/work/foc/' };
  it('is a button that opens the photo, shaped like the photo', () => {
    const html = tileHTML(item, 7, 1.333);
    expect(html).toMatch(/^<button type="button" class="tile"/);
    expect(html).toContain('data-i="7"');
    expect(html).toContain('--r:1.333');
    expect(html).toContain('aria-label="FOC: bring &lt;up&gt; &amp; test"');
  });
  it('marks copies as hidden from assistive tech and tab order', () => {
    const html = tileHTML(item, 7, 1.333, true);
    expect(html).toContain('data-copy');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('tabindex="-1"');
  });
  it('renders videos muted, looping and lazy', () => {
    const html = tileHTML({ ...item, kind: 'video', src: '/v.mp4', poster: '/p.webp' }, 0, 1.333);
    expect(html).toMatch(/<video[^>]*muted[^>]*loop[^>]*playsinline[^>]*preload="none"/);
    expect(html).toContain('poster="/p.webp"');
  });
  it('uses the caption alone when there is no project', () => {
    expect(tileHTML({ ...item, title: undefined }, 0, 1)).toContain('aria-label="bring &lt;up&gt; &amp; test"');
  });
  it('fits board renders instead of cropping them', () => {
    expect(tileHTML({ ...item, contain: true }, 0, 1)).toContain('class="tile tile--contain"');
  });
});

describe('trackHTML', () => {
  it('only the first `unique` tiles are real; padding and the loop duplicate are copies', () => {
    const { a, uniqueA } = buildRows(mk(2), { rowH: 180, gap: 14, minWidth: 3000 });
    const html = trackHTML(a, uniqueA, ['m0', 'm1']);
    const tiles = html.match(/<button [^>]*>/g)!;
    expect(tiles.length).toBe(a.length * 2);
    expect(tiles.filter((t) => !t.includes('data-copy')).length).toBe(1);
  });
});
