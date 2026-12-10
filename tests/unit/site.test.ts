import { describe, it, expect } from 'vitest';
import { showsInProgress } from '../../src/lib/site';

describe('showsInProgress', () => {
  it('keeps the home page and the 404 page as they are', () => {
    for (const p of ['/', '', '/index.html', '/404', '/404/', '/404.html']) expect(showsInProgress(p, false), p).toBe(false);
  });

  it('puts every other page behind the in-progress notice', () => {
    for (const p of ['/work/', '/work/note-detection-machine/', '/boards/', '/notebook/', '/about/', '/contact/']) {
      expect(showsInProgress(p, false), p).toBe(true);
    }
  });

  it('shows everything in a full-site build', () => {
    expect(showsInProgress('/work/', true)).toBe(false);
  });
});
