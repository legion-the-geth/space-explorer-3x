import { describe, expect, it } from 'vitest';
import { firstLight, surfaceInputs } from '../simulation/firstLight';
import { oceanField, oceanMap } from './ocean';

const seed = surfaceInputs(firstLight.bodies, 'ocean').surfaceSeed;

describe('ocean field', () => {
  it('replays the fixture and separates worlds', () => {
    const data = oceanMap(seed, 64);
    expect(data.length).toBe(64 * 32 * 4);
    expect(data).toEqual(oceanMap(seed, 64));
    expect(data).not.toEqual(oceanMap('another', 64));
    for (let i = 0; i < 4; i++) {
      const channel = data.filter((_, n) => n % 4 === i);
      expect(Math.max(...channel) - Math.min(...channel)).toBeGreaterThan(150);
    }
  });

  it('meets continuously at the poles and across the meridian', () => {
    const field = oceanField(seed);
    for (const sign of [-1, 1]) {
      const epsilon = 1e-8;
      expect(field(epsilon, sign, 0)).toBeCloseTo(field(0, sign, -epsilon), 4);
      expect(field(-0.8, sign * 0.6, epsilon)).toBeCloseTo(field(-0.8, sign * 0.6, -epsilon), 4);
    }
  });

  it('requires an integral 2:1 raster', () => {
    for (const width of [0, -2, 1.5, 65]) expect(() => oceanMap(seed, width)).toThrow(RangeError);
  });
});
