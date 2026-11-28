import { describe, it, expect } from 'vitest';
import { rawGithubUrl, viewerState } from '../../src/lib/kicad';

const base = { repo: 'a/b', ref: 'main', sheets: [], mode: 'auto' as const, publishLayouts: true, pcb: 'x.kicad_pcb' };

describe('rawGithubUrl', () => {
  it('builds a raw.githubusercontent URL and encodes spaces', () => {
    expect(rawGithubUrl('Vishal-Mutha/foc', 'main', 'hw/my board.kicad_pcb')).toBe(
      'https://raw.githubusercontent.com/Vishal-Mutha/foc/main/hw/my%20board.kicad_pcb',
    );
  });
});

describe('viewerState', () => {
  it('is unavailable without a kicad block', () => expect(viewerState(undefined, true)).toBe('unavailable'));
  it('is nda when layouts are not published, even with a snapshot', () =>
    expect(viewerState({ ...base, publishLayouts: false }, true)).toBe('nda'));
  it('snapshot mode needs a snapshot', () => {
    expect(viewerState({ ...base, mode: 'snapshot' }, true)).toBe('snapshot');
    expect(viewerState({ ...base, mode: 'snapshot' }, false)).toBe('unavailable');
  });
  it('live and auto modes offer the live viewer, with the snapshot when there is one', () => {
    expect(viewerState({ ...base, mode: 'live' }, true)).toBe('snapshot+live');
    expect(viewerState({ ...base, mode: 'live' }, false)).toBe('live');
    expect(viewerState({ ...base, mode: 'auto' }, true)).toBe('snapshot+live');
    expect(viewerState({ ...base, mode: 'auto' }, false)).toBe('live');
  });
  it('is unavailable when no files are listed', () =>
    expect(viewerState({ ...base, pcb: undefined }, false)).toBe('unavailable'));
});

import { layerLabel, presetLayers, PRESETS } from '../../src/lib/kicad';

const LAYERS = ['B.Silkscreen', 'B.Mask', 'B.Cu', 'In2.Cu', 'In1.Cu', 'F.Cu', 'F.Mask', 'F.Silkscreen', 'Edge.Cuts'];

describe('layerLabel', () => {
  it('names layers the way a person would', () => {
    expect(layerLabel('F.Cu')).toBe('Top copper');
    expect(layerLabel('B.Cu')).toBe('Bottom copper');
    expect(layerLabel('In2.Cu')).toBe('Inner copper 2');
    expect(layerLabel('F.Silkscreen')).toBe('Top silkscreen');
    expect(layerLabel('B.Mask')).toBe('Bottom solder mask');
    expect(layerLabel('Edge.Cuts')).toBe('Board outline');
    expect(layerLabel('User.Drawings')).toBe('User.Drawings');
  });
});

describe('presetLayers', () => {
  it('top shows the top side and the outline', () =>
    expect(presetLayers('top', LAYERS)).toEqual(['F.Cu', 'F.Mask', 'F.Silkscreen', 'Edge.Cuts']));
  it('bottom shows the bottom side and the outline', () =>
    expect(presetLayers('bottom', LAYERS)).toEqual(['B.Silkscreen', 'B.Mask', 'B.Cu', 'Edge.Cuts']));
  it('copper shows every copper layer and the outline', () =>
    expect(presetLayers('copper', LAYERS)).toEqual(['B.Cu', 'In2.Cu', 'In1.Cu', 'F.Cu', 'Edge.Cuts']));
  it('all shows everything', () => expect(presetLayers('all', LAYERS)).toEqual(LAYERS));
  it('every preset is offered in the order top, bottom, copper, all', () =>
    expect(PRESETS.map((p) => p.key)).toEqual(['top', 'bottom', 'copper', 'all']));
});
