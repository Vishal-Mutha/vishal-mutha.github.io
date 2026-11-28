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

/**
 * A bus of parallel copper tracks routed left to right across a `width` × `height` box,
 * using only horizontal runs and 45° jogs. Deterministic for a given seed.
 */
export function routeBus(opts: { seed: number; width: number; height: number; tracks?: number; pitch?: number }): Bus {
  const { seed, width: W, height: H, tracks = 3, pitch = 10 } = opts;
  const rand = mulberry32(seed);
  const margin = ((tracks - 1) * pitch) / 2 + 6;
  const span = Math.max(0, H - 2 * margin);
  const jogs = 2 + Math.floor(rand() * 3);
  const cell = W / (jogs + 1);

  let y = margin + rand() * span;
  const center: [number, number][] = [[0, y]];
  const vias: { x: number; y: number }[] = [];
  for (let j = 0; j < jogs; j++) {
    const x0 = cell * (j + 0.6) + rand() * cell * 0.3;
    let target = margin + rand() * span;
    let dy = target - y;
    const maxDy = Math.min(cell * 0.5, span);
    if (Math.abs(dy) > maxDy) dy = Math.sign(dy) * maxDy;
    if (Math.abs(dy) < 12 && span >= 24) dy = y - margin > span / 2 ? -Math.min(24, y - margin) : Math.min(24, margin + span - y);
    target = y + dy;
    center.push([x0, y], [x0 + Math.abs(dy), target]);
    const lane = Math.floor(rand() * tracks);
    vias.push({ x: r1(x0 - 18 - rand() * 30), y: r1(y + (lane - (tracks - 1) / 2) * pitch) });
    y = target;
  }
  center.push([W, y]);

  const paths = Array.from({ length: tracks }, (_, i) => {
    const off = (i - (tracks - 1) / 2) * pitch;
    return center.map(([x, cy], k) => `${k === 0 ? 'M' : 'L'}${r1(x)} ${r1(cy + off)}`).join(' ');
  });
  return { paths, vias };
}
