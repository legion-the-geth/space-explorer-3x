import { describe, expect, it } from 'vitest';
import { cloudMap, iceMap } from './surfaces';

it('reproduces clouds independently of other texture generations', () => {
  const pixels = cloudMap('first-light-v1:test', 64);
  expect(pixels).toHaveLength(64 * 32 * 4);
  expect(cloudMap('other', 64)).not.toEqual(pixels);
  expect(cloudMap('first-light-v1:test', 64)).toEqual(pixels);
});

describe('spherical ice', () => {
  const seed = 'first-light-v1:ice';
  const width = 512;
  const height = width / 2;
  const { color, detail } = iceMap(seed, width);

  it('reproduces both layers and rejects fractional rows', () => {
    const a = iceMap(seed, 64);
    const b = iceMap('other', 64);
    expect(a.color).not.toEqual(b.color);
    expect(a.detail).not.toEqual(b.detail);
    expect(iceMap(seed, 64)).toEqual(a);
    expect(() => iceMap(seed, 63)).toThrow(RangeError);
  });

  it('keeps polar rings smooth and the longitude seam comparable to its neighbours', () => {
    // At the last half-texel from a pole, a full turn covers only a tiny cap.
    function contrast(row: number, column: number) {
      const start = row * width * 4;
      const here = color[start + column * 4] ?? 0;
      const next = color[start + ((column + 1) % width) * 4] ?? 0;
      return Math.abs(here - next);
    }
    const ring = (row: number) =>
      Array.from({ length: width }, (_, i) => contrast(row, i)).reduce((a, b) => a + b, 0);
    const equator = ring(height / 2);
    expect(equator).toBeGreaterThan(width);
    expect(ring(0)).toBeLessThan(equator / 10);
    expect(ring(height - 1)).toBeLessThan(equator / 10);
    let seam = 0;
    let adjacent = 0;
    for (let j = 0; j < height; j++) {
      seam += contrast(j, width - 1);
      adjacent += contrast(j, 0) + contrast(j, width - 2);
    }
    expect(seam).toBeLessThan(adjacent);
  });

  it('encodes outward unit normals, varying slopes and polished and frosted regions', () => {
    expect(detail).toHaveLength(width * height * 4);
    let maxError = 0;
    let minDot = 1;
    let smoothest = 255;
    let roughest = 0;
    for (let j = 0; j < height; j += 5) {
      const lat = ((j + 0.5) / height - 0.5) * Math.PI;
      for (let i = 0; i < width; i += 5) {
        const k = 4 * (j * width + i);
        const lon = ((i + 0.5) / width) * 2 * Math.PI;
        const x = (detail[k] ?? 0) / 127.5 - 1;
        const y = (detail[k + 1] ?? 0) / 127.5 - 1;
        const z = (detail[k + 2] ?? 0) / 127.5 - 1;
        const dot = Math.cos(lat) * (-x * Math.cos(lon) + z * Math.sin(lon)) + y * Math.sin(lat);
        minDot = Math.min(minDot, dot);
        maxError = Math.max(maxError, Math.abs(1 - Math.hypot(x, y, z)));
        smoothest = Math.min(smoothest, detail[k + 3] ?? 255);
        roughest = Math.max(roughest, detail[k + 3] ?? 0);
      }
    }
    expect(maxError).toBeLessThan(0.007);
    expect(minDot).toBeGreaterThan(0);
    expect(minDot).toBeLessThan(0.97);
    expect(smoothest).toBeLessThan(80);
    expect(roughest).toBeGreaterThan(180);
  });

  it('emits from occluded fractures only at peak intensity', () => {
    expect(color).toHaveLength(width * height * 4);
    let luminous = 0;
    let brightestBase = 0;
    for (let k = 0; k < color.length; k += 4) {
      if ((color[k + 3] ?? 0) < 200) continue;
      luminous++;
      brightestBase = Math.max(brightestBase, color[k + 2] ?? 0);
    }
    expect(luminous).toBeGreaterThan(0);
    expect(brightestBase).toBeLessThan(160);
  });
});
