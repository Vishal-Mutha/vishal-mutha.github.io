import { describe, it, expect } from 'vitest';
import { tileHTML } from '../../src/lib/belt';

const item = { slug: 'foc', title: 'FOC <driver> & co', type: 'project', coverSrc: '/c.svg' };

describe('tileHTML', () => {
  it('links to the work page and tags the type', () => {
    const html = tileHTML(item);
    expect(html).toContain('href="/work/foc/"');
    expect(html).toContain('data-tile');
    expect(html).toContain('data-type="project"');
    expect(html).toContain('>Project<');
  });
  it('escapes the title', () => {
    expect(tileHTML(item)).toContain('FOC &lt;driver&gt; &amp; co');
  });
  it('marks duplicate copies as hidden from assistive tech and tab order', () => {
    const html = tileHTML(item, true);
    expect(html).toContain('data-copy');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('tabindex="-1"');
  });
  it('renders a lazy muted video when the item has one', () => {
    const html = tileHTML({ ...item, video: { src: '/v.mp4', poster: '/p.jpg' } });
    expect(html).toMatch(/<video[^>]*muted[^>]*loop[^>]*playsinline[^>]*preload="none"/);
    expect(html).toContain('poster="/p.jpg"');
  });
});
