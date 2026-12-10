import { describe, it, expect } from 'vitest';
import { routeBus } from '../../src/lib/trace';

const segs = (d: string) => {
  const pts = [...d.matchAll(/[ML]\s*(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  return pts.slice(1).map((p, i) => [pts[i], p]);
};

describe('routeBus', () => {
  const bus = routeBus({ seed: 3, width: 1000, height: 120, tracks: 3, pitch: 10 });

  it('draws one path per track, starting at the left edge and running to the right edge or into a via', () => {
    expect(bus.paths).toHaveLength(3);
    for (const d of bus.paths) {
      const s = segs(d);
      expect(s[0][0][0]).toBe(0);
      const [ex, ey] = s[s.length - 1][1];
      const endsInVia = bus.vias.some((v) => v.kind === 'end' && Math.hypot(v.x - ex, v.y - ey) < 0.01);
      expect(ex === 1000 || endsInVia).toBe(true);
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
    return undefined; // this track has already ended in a via
  };
  const distToPath = (d: string, px: number, py: number) =>
    Math.min(...segs(d).map(([[x1, y1], [x2, y2]]) => {
      const dx = x2 - x1, dy = y2 - y1, len = dx * dx + dy * dy;
      const t = len ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len)) : 0;
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }));

  const buses = [1, 3, 7, 11, 29, 31, 53, 71, 97].map((seed) => ({ seed, pitch: 9, bus: routeBus({ seed, width: 1120, height: 80, tracks: 3, pitch: 9 }) }));

  it('keeps every other track clear of each via, like the KiCad router', () => {
    for (const { bus, pitch } of buses) {
      for (const v of bus.vias) {
        const dists = bus.paths.map((d) => distToPath(d, v.x, v.y)).sort((a, b) => a - b);
        expect(dists[0]).toBeLessThan(0.01); // the via sits on its own track
        for (const other of dists.slice(1)) expect(other).toBeGreaterThanOrEqual(pitch + 4);
      }
    }
  });

  it('mixes the three kinds of via: ending a track, bending the neighbours, shifting to one side', () => {
    const kinds = buses.flatMap(({ bus }) => bus.vias.map((v) => v.kind));
    expect(kinds).toContain('end');
    expect(kinds).toContain('bend');
    expect(kinds).toContain('shift');
  });

  it('lets a bus pin the kind of a particular via', () => {
    const pinned = routeBus({ seed: 7, width: 1120, height: 80, tracks: 3, pitch: 9, vias: [undefined, { kind: 'shift', side: -1 }] });
    expect(pinned.vias[1].kind).toBe('shift');
  });

  it('a shifted via moves its own track to one side and leaves the track on the other side straight', () => {
    const b = routeBus({ seed: 7, width: 1120, height: 80, tracks: 3, pitch: 9, vias: [undefined, { kind: 'shift', side: -1 }] });
    const v = b.vias[1];
    const own = b.paths.map((d) => distToPath(d, v.x, v.y)).findIndex((d) => d < 0.01);
    expect(own).toBeGreaterThanOrEqual(0);
    // the via sits above where its track normally runs
    expect(yAt(b.paths[own], v.x - 60)! - v.y).toBeGreaterThan(3);
    // the track below it runs straight past
    if (own + 1 < b.paths.length) {
      const below = b.paths[own + 1];
      const ys = [-30, -15, 0, 15, 30].map((dx) => yAt(below, v.x + dx)!);
      expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.01);
    }
  });

  it('ends a track only where the via is, and never the last track', () => {
    for (const { bus } of buses) {
      const ends = bus.vias.filter((v) => v.kind === 'end');
      const stopped = bus.paths.filter((d) => { const s = segs(d); return s[s.length - 1][1][0] < 1120; });
      expect(stopped).toHaveLength(ends.length);
      expect(stopped.length).toBeLessThan(bus.paths.length);
    }
  });

  it('never lets tracks cross or squeeze closer than the pitch', () => {
    for (const { bus, pitch } of buses) {
      for (let x = 0; x <= 1120; x += 2) {
        const ys = bus.paths.map((d) => yAt(d, x)).filter((y): y is number => y !== undefined);
        for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(pitch - 0.01);
      }
    }
  });

  it('keeps the gap between neighbouring tracks even, on straights and on 45° bends alike', () => {
    for (const { bus, pitch } of buses) {
      for (let i = 1; i < bus.paths.length; i++) {
        for (const [d, other] of [[bus.paths[i - 1], bus.paths[i]], [bus.paths[i], bus.paths[i - 1]]]) {
          const otherEnd = segs(other).at(-1)![1][0];
          for (const [[x1, y1], [x2, y2]] of segs(d)) {
            for (let t = 0; t <= 1; t += 0.25) {
              const px = x1 + (x2 - x1) * t, py = y1 + (y2 - y1) * t;
              if (px > otherEnd - pitch * 3) continue; // the other track has stopped in a via
              expect(distToPath(other, px, py)).toBeGreaterThanOrEqual(pitch - 0.05);
            }
          }
        }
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
