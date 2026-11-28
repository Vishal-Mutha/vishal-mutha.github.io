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
