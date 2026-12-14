import { describe, expect, it } from 'vitest';
import { firstLight, surfaceInputs } from '../simulation/firstLight';
import { weatherField, weatherMap } from './oceanWeather';

const seed = surfaceInputs(firstLight.bodies, 'ocean').surfaceSeed;

describe('ocean weather', () => {
  it('replays the same weather for one world and changes it for another', () => {
    const weather = weatherMap(seed, 64);
    expect(weather.bytes).toHaveLength(64 * 32 * 4);
    expect(weather).toEqual(weatherMap(seed, 64));
    expect(weather.bytes).not.toEqual(weatherMap('other', 64).bytes);
    expect(() => weatherMap(seed, 63)).toThrow(RangeError);
  });

  it('preserves the density and height fields at the seam and poles', () => {
    const field = weatherField(seed);
    for (const sign of [-1, 1]) {
      for (const key of ['density', 'relief', 'grain', 'tufts'] as const) {
        expect(field(1e-8, sign, 0)[key]).toBeCloseTo(field(0, sign, 1e-8)[key], 4);
        expect(field(-0.8, sign * 0.6, 1e-8)[key]).toBeCloseTo(
          field(-0.8, sign * 0.6, -1e-8)[key],
          4
        );
      }
    }
  });

  it('covers the requested fraction of the sphere with dense cloud columns', () => {
    const width = 512;
    const { bytes, shifts } = weatherMap(seed, width);
    for (const percent of [15, 24, 30, 40]) {
      const shift = shifts[percent] ?? NaN;
      let dense = 0;
      let total = 0;
      for (let j = 0; j < width / 2; j++) {
        const area = Math.sin(((j + 0.5) * 2 * Math.PI) / width);
        for (let i = 0; i < width; i++) {
          const value = bytes[4 * (j * width + i)] ?? NaN;
          if (value / 255 + shift >= 0.5) dense += area;
          total += area;
        }
      }
      expect(Math.abs((100 * dense) / total - percent)).toBeLessThan(1);
    }
  });
});
