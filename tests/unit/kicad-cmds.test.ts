import { describe, it, expect } from 'vitest';
// @ts-ignore - plain ESM helper used by the node script
import { buildExportCommands, layerAliases, layerColor, layerFile, orderSheets, shouldExport, viewerLayers } from '../../scripts/lib/kicad-cmds.mjs';

const W = '/tmp/w';
const O = '/site/public/kicad';
const R = '/site/src/assets/renders';

const PCB_HEADER = `(kicad_pcb (version 20250114)
	(layers
		(0 "F.Cu" signal)
		(4 "In1.Cu" signal)
		(6 "In2.Cu" signal)
		(2 "B.Cu" signal)
		(5 "F.SilkS" user "F.Silkscreen")
		(7 "B.SilkS" user "B.Silkscreen")
		(1 "F.Mask" user)
		(3 "B.Mask" user)
		(25 "Edge.Cuts" user)
		(35 "F.Fab" user)
	)
	(setup (stackup (layer "F.SilkS" (type "Top Silk Screen"))))`;

describe('viewerLayers', () => {
  it('lists the layers worth viewing, stacked bottom to top', () => {
    expect(viewerLayers(PCB_HEADER)).toEqual([
      'B.Silkscreen', 'B.Mask', 'B.Cu', 'In2.Cu', 'In1.Cu', 'F.Cu', 'F.Mask', 'F.Silkscreen', 'Edge.Cuts',
    ]);
  });
  it('handles a 2-layer board', () => {
    const two = PCB_HEADER.replace(/\s*\(4 "In1.Cu" signal\)/, '').replace(/\s*\(6 "In2.Cu" signal\)/, '');
    expect(viewerLayers(two)).toEqual(['B.Silkscreen', 'B.Mask', 'B.Cu', 'F.Cu', 'F.Mask', 'F.Silkscreen', 'Edge.Cuts']);
  });
});

describe('layerFile', () => {
  it('matches kicad-cli --mode-multi naming', () => {
    expect(layerFile('hw/FOC-driver.kicad_pcb', 'F.Cu')).toBe('FOC-driver-F_Cu.svg');
    expect(layerFile('FOC-driver.kicad_pcb', 'Edge.Cuts')).toBe('FOC-driver-Edge_Cuts.svg');
  });
  it('uses the custom name when a layer was renamed in KiCad', () => {
    expect(layerFile('pic.kicad_pcb', 'F.Cu', { 'F.Cu': 'top_layer' })).toBe('pic-top_layer.svg');
    expect(layerFile('pic.kicad_pcb', 'B.Mask', { 'F.Cu': 'top_layer' })).toBe('pic-B_Mask.svg');
  });
});

describe('layerAliases', () => {
  it('finds layers that were given their own names', () => {
    const renamed = PCB_HEADER.replace('(0 "F.Cu" signal)', '(0 "F.Cu" signal "top_layer")').replace('(2 "B.Cu" signal)', '(2 "B.Cu" signal "bottom layer")');
    expect(layerAliases(renamed)).toEqual({ 'F.Cu': 'top_layer', 'B.Cu': 'bottom layer' });
  });
  it('ignores the standard long names of silkscreen layers', () => {
    expect(layerAliases(PCB_HEADER)).toEqual({});
  });
});

describe('layerColor', () => {
  it('picks the colour the layer was plotted in', () => {
    const svg = '<g style="fill:#C83434; stroke:#C83434"><path style="fill:#FFFFFF"/><path style="fill:#C83434"/></g>';
    expect(layerColor(svg)).toBe('#c83434');
  });
  it('falls back to copper when it cannot tell', () => {
    expect(layerColor('<svg/>')).toBe('#b2602a');
  });
});

describe('buildExportCommands', () => {
  it('exports every schematic sheet as SVG without the drawing sheet', () => {
    const cmds = buildExportCommands({ slug: 'foc', schematic: 'hw/foc.kicad_sch' }, W, O, R);
    expect(cmds).toEqual([
      ['kicad-cli', 'sch', 'export', 'svg', '--output', `${O}/foc/sch`, '--exclude-drawing-sheet', `${W}/hw/foc.kicad_sch`],
    ]);
  });

  it('exports each PCB layer to its own aligned SVG, plus two 3D renders', () => {
    const cmds = buildExportCommands({ slug: 'foc', pcb: 'hw/foc.kicad_pcb', layers: ['B.Cu', 'F.Cu', 'Edge.Cuts'] }, W, O, R);
    expect(cmds[0]).toEqual([
      'kicad-cli', 'pcb', 'export', 'svg', '--mode-multi', '--page-size-mode', '2', '--exclude-drawing-sheet',
      '--layers', 'B.Cu,F.Cu,Edge.Cuts', '--output', `${O}/foc/pcb`, `${W}/hw/foc.kicad_pcb`,
    ]);
    expect(cmds[1].slice(0, 3)).toEqual(['kicad-cli', 'pcb', 'render']);
    expect(cmds[1]).toContain(`${R}/foc/top.png`);
    expect(cmds[2]).toContain(`${R}/foc/angle.png`);
    expect(cmds[2]).toContain('--perspective');
    expect(cmds).toHaveLength(3);
  });
});

describe('shouldExport', () => {
  it('is false without a kicad block', () => expect(shouldExport({})).toBe(false));
  it('is false when layouts are not published', () =>
    expect(shouldExport({ kicad: { repo: 'a/b', pcb: 'x.kicad_pcb', publishLayouts: false } })).toBe(false));
  it('is false when no files are listed', () => expect(shouldExport({ kicad: { repo: 'a/b' } })).toBe(false));
  it('is true for a published board', () => expect(shouldExport({ kicad: { repo: 'a/b', pcb: 'x.kicad_pcb' } })).toBe(true));
});

describe('orderSheets', () => {
  it('puts the root sheet first, then the rest alphabetically', () => {
    expect(orderSheets(['pic-sockets.svg', 'pic.svg', 'pic-power.svg'], 'hw/pic.kicad_sch')).toEqual([
      'sch/pic.svg', 'sch/pic-power.svg', 'sch/pic-sockets.svg',
    ]);
  });
});
