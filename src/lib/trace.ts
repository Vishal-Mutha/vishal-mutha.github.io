export type ViaKind = 'end' | 'bend' | 'shift';
export type Via = { x: number; y: number; kind: ViaKind };
/** Pin the kind (and for 'end'/'shift', the side: -1 up, 1 down) of the n-th via of a bus. */
export type ViaPin = { kind: ViaKind; side?: -1 | 1 } | undefined;
export type Bus = { paths: string[]; vias: Via[] };

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** How far tracks step aside for a via. */
export const VIA_BEND = 5;
/** Half the length of the straight section that runs past a via. */
const VIA_HALF = 7;
/** How far a 45° corner slides along a run per unit of parallel offset (√2 − 1). */
const MITER = Math.SQRT2 - 1;

type Pt = [number, number];
type PlacedVia = Via & { lane: number; side: number };

/** Splice a local detour into the straight run of `pts` that contains it. Returns false if no run does. */
function detour(pts: Pt[], local: Pt[]): boolean {
  const [x1] = local[0], [x2] = local[local.length - 1];
  const k = pts.findIndex(([x, y], n) => n < pts.length - 1 && x <= x1 && pts[n + 1][0] >= x2 && Math.abs(pts[n + 1][1] - y) < 0.01);
  if (k < 0) return false;
  pts.splice(k + 1, 0, ...local);
  return true;
}

/**
 * A bus of parallel copper tracks routed left to right across a `width` × `height` box,
 * using only horizontal runs and 45° jogs. Tracks are true parallel offsets of one centre
 * line, so the gap between them is the same on straights and on bends.
 *
 * Vias come in three kinds, picked at random but fixed per seed (or pinned with `vias`):
 *  - 'bend':  the via sits on a track that carries straight on, and the tracks on both
 *             sides step out with 45° bends to keep clearance;
 *  - 'shift': the via sits a little to one side, its own track bends over to it, the tracks
 *             on that side make room, and the track on the other side runs straight past;
 *  - 'end':   an outer track steps out of the bus and stops in the via (it drops to another
 *             layer), and the bus carries on one track narrower.
 */
export function routeBus(opts: { seed: number; width: number; height: number; tracks?: number; pitch?: number; vias?: ViaPin[] }): Bus {
  const { seed, width: W, height: H, tracks = 3, pitch = 10, vias: pins = [] } = opts;
  const rand = mulberry32(seed);
  const kindRand = mulberry32(seed * 7919 + 13); // separate stream, so via kinds don't move the route
  const b = tracks > 1 ? VIA_BEND : 0;
  const offMax = ((tracks - 1) * pitch) / 2;
  const margin = offMax + 6 + 2 * b; // a shifted via can push an outer track out by 2b
  const span = Math.max(0, H - 2 * margin);
  const jogs = 2 + Math.floor(rand() * 3);
  const cell = W / (jogs + 1);
  const plateau = VIA_HALF + b + 4; // half-length of a shifted track's raised section
  const need = plateau + 2 * b + MITER * tracks * pitch + 8 + MITER * offMax; // clear run either side of a via
  const oldReach = VIA_HALF + b;

  let y = margin + rand() * span;
  let runStart = 0;
  const center: Pt[] = [[0, y]];
  const vias: PlacedVia[] = [];
  let lo = 0, hi = tracks - 1; // tracks still running
  for (let j = 0; j < jogs; j++) {
    const x0 = cell * (j + 0.6) + rand() * cell * 0.3;
    let target = margin + rand() * span;
    let dy = target - y;
    const maxDy = Math.min(cell * 0.5, span);
    if (Math.abs(dy) > maxDy) dy = Math.sign(dy) * maxDy;
    if (Math.abs(dy) < 12 && span >= 24) dy = y - margin > span / 2 ? -Math.min(24, y - margin) : Math.min(24, margin + span - y);
    target = y + dy;
    center.push([x0, y], [x0 + Math.abs(dy), target]);

    const laneR = rand();
    const room = x0 - runStart - 2 * oldReach - 16;
    if (room > 0) {
      const want = runStart + oldReach + 8 + rand() * room;
      if (x0 - runStart >= 2 * need) {
        const vx = r1(Math.min(Math.max(want, runStart + need), x0 - need));
        const pin = pins[vias.length];
        const r = kindRand(), sideR = kindRand();
        let kind: ViaKind = pin?.kind ?? (r < 0.3 ? 'end' : r < 0.65 ? 'shift' : 'bend');
        if (kind === 'end' && hi === lo) kind = 'bend';
        if (tracks < 2) kind = 'bend';
        const side = kind === 'bend' ? 0 : pin?.side ?? (sideR < 0.5 ? -1 : 1);
        const lane = kind === 'end' ? (side < 0 ? lo : hi) : lo + Math.floor(laneR * (hi - lo + 1));
        const ly = y + (lane - (tracks - 1) / 2) * pitch;
        vias.push({ x: vx, y: r1(ly + side * b), kind, lane, side });
        if (kind === 'end') side < 0 ? lo++ : hi--;
      }
    }
    runStart = x0 + Math.abs(dy);
    y = target;
  }
  center.push([W, y]);

  const paths = Array.from({ length: tracks }, (_, i) => {
    const off = (i - (tracks - 1) / 2) * pitch;
    // parallel offset of the centre line: runs move by `off`, each 45° corner slides along x
    let pts: Pt[] = [[0, r1(center[0][1] + off)]];
    for (let k = 1; k < center.length - 1; k += 2) {
      const [xa, ya] = center[k], [, yb] = center[k + 1];
      const s = Math.sign(yb - ya);
      const y1 = r1(ya + off), y2 = r1(yb + off);
      const x1 = r1(xa - s * MITER * off);
      pts.push([x1, y1], [x1 + Math.abs(y2 - y1), y2]);
    }
    pts.push([W, r1(center[center.length - 1][1] + off)]);

    const stop = vias.find((v) => v.kind === 'end' && v.lane === i);
    if (stop) {
      const k = pts.findIndex(([x], n) => n < pts.length - 1 && x <= stop.x - b && pts[n + 1][0] >= stop.x);
      const base = pts[k][1];
      pts = [...pts.slice(0, k + 1), [stop.x - b, base], [stop.x, base + stop.side * b]];
    }
    for (const v of vias) {
      if (v.kind === 'end') continue;
      const rel = i - v.lane;
      const k = pts.findIndex(([x], n) => n < pts.length - 1 && x <= v.x && pts[n + 1][0] >= v.x);
      if (k < 0) continue; // this track ended before here
      const base = pts[k][1];
      if (v.kind === 'bend' && rel !== 0) {
        const t = Math.sign(rel), w = r1(MITER * (Math.abs(rel) - 1) * pitch);
        const a = v.x - VIA_HALF - w, c = v.x + VIA_HALF + w;
        detour(pts, [[a - b, base], [a, base + t * b], [c, base + t * b], [c + b, base]]);
      } else if (v.kind === 'shift' && rel === 0) {
        const a = v.x - plateau, c = v.x + plateau;
        detour(pts, [[a - b, base], [a, base + v.side * b], [c, base + v.side * b], [c + b, base]]);
      } else if (v.kind === 'shift' && Math.sign(rel) === v.side) {
        // one 45° step of 2b, starting where it stays parallel to the via track's own step
        const m = Math.abs(rel), S = v.side;
        const w = r1(MITER * m * pitch);
        const a = v.x - plateau - b - w, c = v.x + plateau + b + w;
        detour(pts, [[a, base], [a + 2 * b, base + 2 * S * b], [c - 2 * b, base + 2 * S * b], [c, base]]);
      }
    }
    return pts.map(([x, py], k) => `${k === 0 ? 'M' : 'L'}${r1(x)} ${r1(py)}`).join(' ');
  });
  return { paths, vias: vias.map(({ x, y: vy, kind }) => ({ x, y: vy, kind })) };
}
