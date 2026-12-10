export type Bus = { paths: string[]; vias: { x: number; y: number }[] };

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

/** How far the neighbouring tracks step out around a via, and half the length they stay out. */
export const VIA_BEND = 5;
const VIA_HALF = 7;

/**
 * A bus of parallel copper tracks routed left to right across a `width` × `height` box,
 * using only horizontal runs and 45° jogs. Each via sits on one track, and the tracks
 * beside it bend out around it with 45° steps, the way the KiCad router keeps clearance.
 * Deterministic for a given seed.
 */
export function routeBus(opts: { seed: number; width: number; height: number; tracks?: number; pitch?: number }): Bus {
  const { seed, width: W, height: H, tracks = 3, pitch = 10 } = opts;
  const rand = mulberry32(seed);
  const bend = tracks > 1 ? VIA_BEND : 0;
  const margin = ((tracks - 1) * pitch) / 2 + 6 + bend;
  const span = Math.max(0, H - 2 * margin);
  const jogs = 2 + Math.floor(rand() * 3);
  const cell = W / (jogs + 1);
  const reach = VIA_HALF + bend; // half the length of a bend around a via

  let y = margin + rand() * span;
  let runStart = 0;
  const center: [number, number][] = [[0, y]];
  const vias: { x: number; y: number; lane: number }[] = [];
  for (let j = 0; j < jogs; j++) {
    const x0 = cell * (j + 0.6) + rand() * cell * 0.3;
    let target = margin + rand() * span;
    let dy = target - y;
    const maxDy = Math.min(cell * 0.5, span);
    if (Math.abs(dy) > maxDy) dy = Math.sign(dy) * maxDy;
    if (Math.abs(dy) < 12 && span >= 24) dy = y - margin > span / 2 ? -Math.min(24, y - margin) : Math.min(24, margin + span - y);
    target = y + dy;
    center.push([x0, y], [x0 + Math.abs(dy), target]);
    // the via goes somewhere along the straight run before this jog, if there's room for the bend
    const lane = Math.floor(rand() * tracks);
    const room = x0 - runStart - 2 * reach - 16;
    if (room > 0) {
      const vx = runStart + reach + 8 + rand() * room;
      vias.push({ x: r1(vx), y: r1(y + (lane - (tracks - 1) / 2) * pitch), lane });
    }
    runStart = x0 + Math.abs(dy);
    y = target;
  }
  center.push([W, y]);

  const paths = Array.from({ length: tracks }, (_, i) => {
    const off = (i - (tracks - 1) / 2) * pitch;
    const pts = center.map(([x, cy]) => [x, cy + off]);
    for (const v of vias) {
      if (v.lane === i) continue;
      const side = Math.sign(i - v.lane);
      const k = pts.findIndex(([x], n) => n < pts.length - 1 && x <= v.x - reach && pts[n + 1][0] >= v.x + reach);
      const base = pts[k][1];
      pts.splice(k + 1, 0,
        [v.x - reach, base], [v.x - VIA_HALF, base + side * bend],
        [v.x + VIA_HALF, base + side * bend], [v.x + reach, base]);
    }
    return pts.map(([x, py], k) => `${k === 0 ? 'M' : 'L'}${r1(x)} ${r1(py)}`).join(' ');
  });
  return { paths, vias: vias.map(({ x, y: vy }) => ({ x, y: vy })) };
}
