import { describe, it, expect } from 'vitest';
import { wiringImage } from '../../src/lib/wiring';

describe('wiringImage', () => {
  const files = {
    '/src/assets/wiring/note-detection-machine.png': 'png',
    '/src/assets/wiring/note-detection-machine.svg': 'svg',
    '/src/assets/wiring/micromouse.jpg': 'jpg',
    '/src/assets/wiring/README.md': 'readme',
  };

  it("finds the project's exported diagram by its slug", () => {
    expect(wiringImage('micromouse', files)).toBe('jpg');
  });

  it('prefers the SVG export when there are several', () => {
    expect(wiringImage('note-detection-machine', files)).toBe('svg');
  });

  it('returns nothing for a project without a diagram', () => {
    expect(wiringImage('esp32s3-foc-bldc', files)).toBeUndefined();
    expect(wiringImage('README', files)).toBeUndefined();
  });
});
