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

  // y of a polyline at x (paths run left to right, x never decreases)
  const yAt = (d: string, x: number) => {
    for (const [[x1, y1], [x2, y2]] of segs(d)) {
      if (x >= x1 && x <= x2) return x2 === x1 ? y1 : y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
    }
    throw new Error(`x ${x} outside path`);
  };
  const distToPath = (d: string, px: number, py: number) =>
    Math.min(...segs(d).map(([[x1, y1], [x2, y2]]) => {
      const dx = x2 - x1, dy = y2 - y1, len = dx * dx + dy * dy;
      const t = len ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len)) : 0;
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }));

  const buses = [1, 3, 7, 11, 29, 31, 53, 71, 97].map((seed) => ({ seed, pitch: 9, bus: routeBus({ seed, width: 1120, height: 80, tracks: 3, pitch: 9 }) }));

  it('bends the neighbouring tracks out around every via, like the KiCad router', () => {
    for (const { bus, pitch } of buses) {
      for (const v of bus.vias) {
        const dists = bus.paths.map((d) => distToPath(d, v.x, v.y)).sort((a, b) => a - b);
        expect(dists[0]).toBeLessThan(0.01); // the via sits on its own track
        for (const other of dists.slice(1)) expect(other).toBeGreaterThanOrEqual(pitch + 4);
      }
    }
  });

  it('never lets tracks cross or squeeze closer than the pitch', () => {
    for (const { bus, pitch } of buses) {
      for (let x = 0; x <= 1120; x += 2) {
        const ys = bus.paths.map((d) => yAt(d, x));
        for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(pitch - 0.01);
      }
    }
  });

  it('keeps the bends inside the box too', () => {
    for (const { bus } of buses) for (const d of bus.paths) for (const [[, y1], [, y2]] of segs(d)) {
      expect(Math.min(y1, y2)).toBeGreaterThanOrEqual(0);
      expect(Math.max(y1, y2)).toBeLessThanOrEqual(80);
    }
  });
});
