import { describe, it, expect } from 'vitest';
import { routeBus } from '../../src/lib/trace';

const segs = (d: string) => {
  const pts = [...d.matchAll(/[ML]\s*(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  return pts.slice(1).map((p, i) => [pts[i], p]);
};

describe('routeBus', () => {
  const bus = routeBus({ seed: 3, width: 1000, height: 120, tracks: 3, pitch: 10 });

  it('draws one path per track, edge to edge', () => {
    expect(bus.paths).toHaveLength(3);
    for (const d of bus.paths) {
      const s = segs(d);
      expect(s[0][0][0]).toBe(0);
      expect(s[s.length - 1][1][0]).toBe(1000);
    }
  });

  it('only routes horizontally or at 45 degrees, like a real board', () => {
    for (const d of bus.paths) {
      for (const [[x1, y1], [x2, y2]] of segs(d)) {
        const dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
        expect(dy === 0 || Math.abs(dx - dy) < 0.01).toBe(true);
      }
    }
  });

  it('stays inside its box', () => {
    for (const d of bus.paths) for (const [[, y1], [, y2]] of segs(d)) {
      expect(Math.min(y1, y2)).toBeGreaterThanOrEqual(0);
      expect(Math.max(y1, y2)).toBeLessThanOrEqual(120);
    }
  });

  it('is deterministic per seed and differs between seeds', () => {
    expect(routeBus({ seed: 3, width: 1000, height: 120, tracks: 3, pitch: 10 })).toEqual(bus);
    expect(routeBus({ seed: 4, width: 1000, height: 120, tracks: 3, pitch: 10 }).paths).not.toEqual(bus.paths);
  });

  it('drops vias on the bus', () => {
    expect(bus.vias.length).toBeGreaterThan(0);
  });
});
