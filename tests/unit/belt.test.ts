import { describe, it, expect } from 'vitest';
import { buildBeltRows, type BeltItem } from '../../src/lib/belt';

const mk = (n: number): BeltItem[] =>
  Array.from({ length: n }, (_, i) => ({ slug: `s${i}`, title: `T${i}`, type: 'project', coverSrc: `/c${i}.svg` }));

describe('buildBeltRows', () => {
  it('splits 14 items alternately and pads each row to the minimum', () => {
    const { rowA, rowB } = buildBeltRows(mk(14), 8);
    expect(rowA.length).toBe(8);
    expect(rowB.length).toBe(8);
    expect(rowA.slice(0, 7).map((i) => i.slug)).toEqual(['s0', 's2', 's4', 's6', 's8', 's10', 's12']);
    expect(rowB.slice(0, 7).map((i) => i.slug)).toEqual(['s1', 's3', 's5', 's7', 's9', 's11', 's13']);
    expect(rowA[7].slug).toBe('s0');
  });

  it('fills both rows from only two items', () => {
    const { rowA, rowB } = buildBeltRows(mk(2), 8);
    expect(rowA.length).toBeGreaterThanOrEqual(8);
    expect(rowB.length).toBeGreaterThanOrEqual(8);
    expect(new Set(rowA.map((i) => i.slug))).toEqual(new Set(['s0']));
  });

  it('puts a single item in both rows', () => {
    const { rowA, rowB } = buildBeltRows(mk(1), 8);
    expect(rowA.length).toBeGreaterThanOrEqual(8);
    expect(rowB.length).toBeGreaterThanOrEqual(8);
    expect(rowB.every((i) => i.slug === 's0')).toBe(true);
  });

  it('returns empty rows for no items', () => {
    expect(buildBeltRows([], 8)).toEqual({ rowA: [], rowB: [], uniqueA: 0, uniqueB: 0 });
  });
});

import { trackHTML } from '../../src/lib/belt';
describe('trackHTML', () => {
  it('marks padding repeats and the loop duplicate as hidden copies', () => {
    const { rowA, uniqueA } = buildBeltRows(mk(2), 12);
    const html = trackHTML(rowA, uniqueA);
    const tiles = html.match(/<a [^>]*data-tile[^>]*>/g)!;
    expect(tiles.length).toBe(24);
    expect(tiles.filter((t) => !t.includes('data-copy')).length).toBe(1);
  });
  it('defaults to 12 tiles per row so wide screens never run out', () => {
    expect(buildBeltRows(mk(2)).rowA.length).toBe(12);
  });
});
