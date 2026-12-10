import { describe, it, expect } from 'vitest';
import { holeXY, resolveWiring, wirePath, wiringSchema, PITCH, type Part } from '../../src/lib/breadboard';

const bb = { id: 'bb1', size: 'full' as const, x: 0, y: 0 };

describe('breadboard holes', () => {
  it('puts columns and rows on the 0.1" grid', () => {
    expect(holeXY(bb, 'a1')).toEqual([36, 72]);
    expect(holeXY(bb, 'j63')).toEqual([36 + 62 * PITCH, 14 * PITCH]);
    expect(holeXY(bb, 'tp1')).toEqual([36, 36]);
    expect(holeXY(bb, 'tn1')).toEqual([36, 18]);
    expect(holeXY(bb, 'bn1')).toEqual([36, 17 * PITCH]);
  });

  it('rejects holes that are not on the board', () => {
    expect(() => holeXY(bb, 'k1')).toThrow(/unknown hole bb1.k1/);
    expect(() => holeXY(bb, 'a64')).toThrow(/unknown hole/);
    expect(() => holeXY(bb, 'tp6')).toThrow(/unknown hole/); // the gap between rail groups
  });
});

const esp: Part = { name: 'ESP32', photo: 'esp.png', w: 100, anchor: 'VIN', pins: { VIN: [10, 10], GPIO34: [46, 10] } };
const parts = { esp };
const wiring = (wires: unknown[]) =>
  wiringSchema.parse({ boards: [bb], parts: [{ id: 'esp', part: 'esp', at: 'bb1.c20' }], wires });

describe('resolveWiring', () => {
  it('places a part by its anchor pin and runs a wire from its pin to a hole', () => {
    const r = resolveWiring(wiring([{ from: 'esp.GPIO34', to: 'bb1.a30', color: 'yellow' }]), parts, 'wiring/x.yaml');
    const [bx, by] = r.shift;
    const c22 = holeXY(bb, 'c22');
    expect(r.wires).toHaveLength(1);
    expect(r.wires[0].points[0]).toEqual([c22[0] + bx, c22[1] + by]);
    const a30 = holeXY(bb, 'a30');
    expect(r.wires[0].points.at(-1)).toEqual([a30[0] + bx, a30[1] + by]);
  });

  it('threads a wire through its via holes in order', () => {
    const r = resolveWiring(wiring([{ from: 'esp.GPIO34', to: 'bb1.a30', color: 'red', via: ['bb1.b25', [500, 40]] }]), parts, 'w.yaml');
    const [bx, by] = r.shift;
    const b25 = holeXY(bb, 'b25');
    expect(r.wires[0].points).toHaveLength(4);
    expect(r.wires[0].points[1]).toEqual([b25[0] + bx, b25[1] + by]);
    expect(r.wires[0].points[2]).toEqual([500 + bx, 40 + by]);
  });

  it('names the file and the bad ref when a wire points nowhere', () => {
    expect(() => resolveWiring(wiring([{ from: 'esp.GPIO43', to: 'bb1.a30', color: 'red' }]), parts, 'wiring/x.yaml')).toThrow(
      /wiring\/x.yaml: unknown ref "esp.GPIO43"/,
    );
    expect(() => resolveWiring(wiring([{ from: 'nope.VIN', to: 'bb1.a30', color: 'red' }]), parts, 'w.yaml')).toThrow(/unknown ref "nope.VIN"/);
  });

  it('only accepts wire colours from the palette', () => {
    expect(() => wiring([{ from: 'esp.VIN', to: 'bb1.a1', color: 'pink' }])).toThrow();
  });

  it('marks parts with no photo on disk as placeholders', () => {
    const r = resolveWiring(wiring([]), parts, 'w.yaml', () => false);
    expect(r.parts[0].placeholder).toBe(true);
    expect(resolveWiring(wiring([]), parts, 'w.yaml').parts[0].placeholder).toBe(false);
  });

  it('shifts everything so the drawing starts at the padding', () => {
    const r = resolveWiring(wiring([]), parts, 'w.yaml');
    expect(r.shift[0]).toBeGreaterThanOrEqual(0);
    expect(r.width).toBeGreaterThan(66 * PITCH);
    expect(r.height).toBeGreaterThan(19 * PITCH);
  });
});

describe('wirePath', () => {
  it('draws a straight wire as one line', () => {
    expect(wirePath([[0, 0], [100, 0]])).toBe('M0 0 L100 0');
  });

  it('rounds the corner of a bent wire', () => {
    const d = wirePath([[0, 0], [100, 0], [100, 80]]);
    expect(d.match(/Q/g)).toHaveLength(1);
    expect(d.startsWith('M0 0')).toBe(true);
    expect(d.endsWith('L100 80')).toBe(true);
  });
});
