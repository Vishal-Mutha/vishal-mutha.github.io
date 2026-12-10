import { z } from 'astro/zod';

/** SVG units per 2.54 mm (one breadboard hole step). */
export const PITCH = 18;
const PAD = 32; // room around the drawing, including the part name labels

export const WIRE_COLORS = {
  red: '#d8342c',
  black: '#2b2b2b',
  yellow: '#e6c43a',
  green: '#3fae5a',
  blue: '#3a7bd5',
  orange: '#e8862a',
  purple: '#9b59d0',
  white: '#e4e1da',
} as const;
export type WireColor = keyof typeof WIRE_COLORS;

type XY = [number, number];
const xy = z.tuple([z.number(), z.number()]);

export const partSchema = z.object({
  name: z.string(),
  /** file name in src/assets/parts/ */
  photo: z.string().optional(),
  /** drawn width and height of the photo, in SVG units */
  w: z.number().positive(),
  h: z.number().positive().optional(),
  /** pin positions on the photo at width `w` */
  pins: z.record(z.string(), xy),
  /** the pin that lands on the placement point */
  anchor: z.string(),
});
export type Part = z.infer<typeof partSchema>;

const boardSchema = z.object({ id: z.string(), size: z.enum(['full', 'half']), x: z.number(), y: z.number() });
export type BoardPlacement = z.infer<typeof boardSchema>;
const point = z.union([z.string(), xy]);

export const wiringSchema = z.object({
  boards: z.array(boardSchema).default([]),
  parts: z.array(
    z.object({
      id: z.string(),
      part: z.string(),
      /** a hole like "bb1.c20", or a position in SVG units */
      at: point,
      rotate: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).default(0),
      /** override the library name, e.g. "TCRT5000 (left)" */
      label: z.string().optional(),
    }),
  ),
  wires: z.array(
    z.object({
      from: z.string(),
      to: z.string(),
      color: z.enum(Object.keys(WIRE_COLORS) as [WireColor, ...WireColor[]]),
      via: z.array(point).default([]),
    }),
  ),
});
export type Wiring = z.infer<typeof wiringSchema>;

export function boardSize(size: 'full' | 'half'): { w: number; h: number; cols: 63 | 30 } {
  const cols = size === 'full' ? 63 : 30;
  return { w: (cols + 3) * PITCH, h: 19 * PITCH, cols };
}

/** Row → y position on the board, in PITCH units. */
export const ROWS: Record<string, number> = { tn: 1, tp: 2, a: 4, b: 5, c: 6, d: 7, e: 8, f: 10, g: 11, h: 12, i: 13, j: 14, bp: 16, bn: 17 };
export const isRail = (row: string) => row.length === 2;
/** Rails come in groups of five holes with a gap after each group. */
export const railHole = (col: number) => (col - 1) % 6 !== 5;

export function holeXY(board: BoardPlacement, hole: string): XY {
  const m = /^(tn|tp|bp|bn|[a-j])(\d+)$/.exec(hole);
  const { cols } = boardSize(board.size);
  const col = m ? Number(m[2]) : 0;
  if (!m || col < 1 || col > cols || (isRail(m[1]) && !railHole(col))) throw new Error(`unknown hole ${board.id}.${hole}`);
  return [board.x + 2 * PITCH + (col - 1) * PITCH, board.y + ROWS[m[1]] * PITCH];
}

function rot([x, y]: XY, deg: number): XY {
  const r = (deg * Math.PI) / 180, c = Math.round(Math.cos(r)), s = Math.round(Math.sin(r));
  return [x * c - y * s, x * s + y * c];
}

export type ResolvedPart = {
  id: string; name: string; photo?: string; placeholder: boolean;
  /** where the anchor pin sits, and the anchor's position on the photo */
  x: number; y: number; ax: number; ay: number; w: number; h: number; rotate: number;
  /** bottom-left of the part's bounding box, for its label */
  labelAt: XY;
};
export type Resolved = {
  width: number; height: number; shift: XY;
  boards: (BoardPlacement & { w: number; h: number; cols: number })[];
  parts: ResolvedPart[];
  wires: { color: string; points: XY[] }[];
};

export function resolveWiring(w: Wiring, lib: Record<string, Part>, file: string, hasPhoto: (name: string) => boolean = () => true): Resolved {
  const boards = new Map(w.boards.map((b) => [b.id, b]));
  const at = (p: string | XY): XY => {
    if (Array.isArray(p)) return p;
    const [id, hole] = p.split('.');
    const b = boards.get(id);
    if (!b || !hole) throw new Error(`${file}: unknown ref "${p}"`);
    return holeXY(b, hole);
  };

  const placed = new Map<string, { part: Part; at: XY; rotate: number }>();
  const parts: ResolvedPart[] = w.parts.map((pl) => {
    const part = lib[pl.part];
    if (!part) throw new Error(`${file}: unknown part "${pl.part}"`);
    const anchor = part.pins[part.anchor];
    if (!anchor) throw new Error(`${file}: part "${pl.part}" has no anchor pin "${part.anchor}"`);
    const [x, y] = at(pl.at);
    placed.set(pl.id, { part, at: [x, y], rotate: pl.rotate });
    const h = part.h ?? part.w;
    const corners = ([[0, 0], [part.w, 0], [0, h], [part.w, h]] as XY[]).map((c) => rot([c[0] - anchor[0], c[1] - anchor[1]], pl.rotate));
    const minX = Math.min(...corners.map((c) => c[0])), maxY = Math.max(...corners.map((c) => c[1]));
    return {
      id: pl.id, name: pl.label ?? part.name, photo: part.photo,
      placeholder: !part.photo || !hasPhoto(part.photo),
      x, y, ax: anchor[0], ay: anchor[1], w: part.w, h, rotate: pl.rotate,
      labelAt: [x + minX, y + maxY],
    };
  });

  const ref = (r: string): XY => {
    const [id, pin] = r.split('.');
    if (boards.has(id)) {
      try { return at(r); } catch { throw new Error(`${file}: unknown ref "${r}"`); }
    }
    const p = placed.get(id);
    const pos = p?.part.pins[pin];
    if (!p || !pos) throw new Error(`${file}: unknown ref "${r}"`);
    const anchor = p.part.pins[p.part.anchor];
    const [dx, dy] = rot([pos[0] - anchor[0], pos[1] - anchor[1]], p.rotate);
    return [p.at[0] + dx, p.at[1] + dy];
  };
  const wires = w.wires.map((wire) => ({ color: WIRE_COLORS[wire.color], points: [ref(wire.from), ...wire.via.map(at), ref(wire.to)] }));

  // bounding box of everything, then shift it to start at the padding
  const xs: number[] = [], ys: number[] = [];
  const add = (x: number, y: number) => { xs.push(x); ys.push(y); };
  const sized = w.boards.map((b) => ({ ...b, ...boardSize(b.size) }));
  sized.forEach((b) => { add(b.x, b.y); add(b.x + b.w, b.y + b.h); });
  parts.forEach((p) => {
    ([[0, 0], [p.w, 0], [0, p.h], [p.w, p.h]] as XY[]).forEach((c) => {
      const [dx, dy] = rot([c[0] - p.ax, c[1] - p.ay], p.rotate);
      add(p.x + dx, p.y + dy);
    });
    add(p.labelAt[0], p.labelAt[1] + 18);
  });
  wires.forEach((wire) => wire.points.forEach(([x, y]) => add(x, y)));
  if (!xs.length) add(0, 0);
  const shift: XY = [PAD - Math.min(...xs), PAD - Math.min(...ys)];
  const mv = ([x, y]: XY): XY => [x + shift[0], y + shift[1]];
  return {
    width: Math.max(...xs) - Math.min(...xs) + 2 * PAD,
    height: Math.max(...ys) - Math.min(...ys) + 2 * PAD,
    shift,
    boards: sized.map((b) => ({ ...b, x: b.x + shift[0], y: b.y + shift[1] })),
    parts: parts.map((p) => {
      const [x, y] = mv([p.x, p.y]);
      return { ...p, x, y, labelAt: mv(p.labelAt) };
    }),
    wires: wires.map((wire) => ({ ...wire, points: wire.points.map(mv) })),
  };
}

const n = (v: number) => String(Math.round(v * 10) / 10);

/** A flat jumper wire through the given points, with rounded bends of radius `r`. */
export function wirePath(points: XY[], r = 8): string {
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1], [cx, cy] = points[i], [nx, ny] = points[i + 1];
    const l1 = Math.hypot(cx - px, cy - py) || 1, l2 = Math.hypot(nx - cx, ny - cy) || 1;
    const k = Math.min(r, l1 / 2, l2 / 2);
    d += ` L${n(cx - ((cx - px) / l1) * k)} ${n(cy - ((cy - py) / l1) * k)} Q${n(cx)} ${n(cy)} ${n(cx + ((nx - cx) / l2) * k)} ${n(cy + ((ny - cy) / l2) * k)}`;
  }
  const [lx, ly] = points[points.length - 1];
  return `${d} L${n(lx)} ${n(ly)}`;
}
