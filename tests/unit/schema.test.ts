import { describe, it, expect } from 'vitest';
import { z } from 'astro/zod';
import { makeWorkSchema } from '../../src/lib/schema';

const schema = makeWorkSchema(() => z.string());
const valid = {
  title: 'ESP32-S3 FOC driver',
  type: 'project',
  date: '2026-08-01',
  summary: 'A 4-layer 12 V, 10 A BLDC driver.',
  cover: './cover.svg',
};

describe('work schema', () => {
  it('parses a valid entry and applies defaults', () => {
    const out = schema.parse({ ...valid, kicad: { repo: 'Vishal-Mutha/foc', pcb: 'hw/foc.kicad_pcb' } });
    expect(out.date).toBeInstanceOf(Date);
    expect(out.kicad?.mode).toBe('auto');
    expect(out.kicad?.publishLayouts).toBe(true);
    expect(out.kicad?.ref).toBe('main');
    expect(out.draft).toBe(false);
    expect(out).not.toHaveProperty('media'); // photos come from src/assets/gallery/<slug>/
  });

  it('rejects an unknown type', () => {
    expect(() => schema.parse({ ...valid, type: 'blog' })).toThrow();
  });

  it('rejects a missing cover', () => {
    const { cover, ...rest } = valid;
    expect(() => schema.parse(rest)).toThrow();
  });

  it('rejects a malformed kicad repo', () => {
    expect(() => schema.parse({ ...valid, kicad: { repo: 'nope' } })).toThrow();
  });

  it('defaults category to side-quest and videos to []', () => {
    const out = schema.parse(valid);
    expect(out.category).toBe('side-quest');
    expect(out.videos).toEqual([]);
    expect(out.yearOnly).toBe(false);
  });

  it('rejects an unknown category', () => {
    expect(() => schema.parse({ ...valid, category: 'misc' })).toThrow();
  });

  it('accepts a hackathon entry with event, result and a YouTube id', () => {
    const out = schema.parse({ ...valid, category: 'hackathon', event: 'TSEC Tech-a-Thon 2024', result: '1st place', videos: [{ youtube: '8mYdH9kHAQE', title: 'Demo' }] });
    expect(out.category).toBe('hackathon');
    expect(out.videos[0].youtube).toBe('8mYdH9kHAQE');
  });

  it('rejects a malformed YouTube id', () => {
    expect(() => schema.parse({ ...valid, videos: [{ youtube: 'nope', title: 'x' }] })).toThrow();
  });
});
