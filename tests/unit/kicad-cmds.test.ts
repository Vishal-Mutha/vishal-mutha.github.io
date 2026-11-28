import { describe, it, expect } from 'vitest';
// @ts-ignore - plain ESM helper used by the node script
import { buildExportCommands, shouldExport } from '../../scripts/lib/kicad-cmds.mjs';

const W = '/tmp/w';
const O = '/site/public/kicad';

describe('buildExportCommands', () => {
  it('exports every schematic sheet as SVG without the drawing sheet', () => {
    const cmds = buildExportCommands({ slug: 'foc', schematic: 'hw/foc.kicad_sch' }, W, O);
    expect(cmds).toEqual([
      ['kicad-cli', 'sch', 'export', 'svg', '--output', `${O}/foc/sch`, '--exclude-drawing-sheet', `${W}/hw/foc.kicad_sch`],
    ]);
  });

  it('exports front and mirrored back views of the board, cropped to the board', () => {
    const cmds = buildExportCommands({ slug: 'foc', pcb: 'hw/foc.kicad_pcb' }, W, O);
    expect(cmds).toEqual([
      ['kicad-cli', 'pcb', 'export', 'svg', '--output', `${O}/foc/pcb-front.svg`, '--layers', 'F.Cu,F.Silkscreen,F.Mask,Edge.Cuts',
        '--mode-single', '--page-size-mode', '2', '--exclude-drawing-sheet', `${W}/hw/foc.kicad_pcb`],
      ['kicad-cli', 'pcb', 'export', 'svg', '--output', `${O}/foc/pcb-back.svg`, '--layers', 'B.Cu,B.Silkscreen,B.Mask,Edge.Cuts',
        '--mode-single', '--page-size-mode', '2', '--exclude-drawing-sheet', '--mirror', `${W}/hw/foc.kicad_pcb`],
    ]);
  });

  it('exports both when both are given, schematic first', () => {
    const cmds = buildExportCommands({ slug: 'x', schematic: 'a.kicad_sch', pcb: 'a.kicad_pcb' }, W, O);
    expect(cmds.map((c: string[]) => c[1])).toEqual(['sch', 'pcb', 'pcb']);
  });
});

describe('shouldExport', () => {
  it('is false without a kicad block', () => expect(shouldExport({})).toBe(false));
  it('is false when layouts are not published', () =>
    expect(shouldExport({ kicad: { repo: 'a/b', pcb: 'x.kicad_pcb', publishLayouts: false } })).toBe(false));
  it('is false when no files are listed', () => expect(shouldExport({ kicad: { repo: 'a/b' } })).toBe(false));
  it('is true for a published board', () => expect(shouldExport({ kicad: { repo: 'a/b', pcb: 'x.kicad_pcb' } })).toBe(true));
});

import { orderSheets } from '../../scripts/lib/kicad-cmds.mjs';
describe('orderSheets', () => {
  it('puts the root sheet first, then the rest alphabetically', () => {
    expect(orderSheets(['pic-sockets.svg', 'pic.svg', 'pic-power.svg'], 'hw/pic.kicad_sch')).toEqual([
      'sch/pic.svg', 'sch/pic-power.svg', 'sch/pic-sockets.svg',
    ]);
  });
});
