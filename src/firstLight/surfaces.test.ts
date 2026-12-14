import { describe, expect, it } from 'vitest';
import { cloudMap } from './surfaces';
import { iceMap } from './ice';
import { overflowScale } from './cloudCoverage';

function expectContinuousSphere(
  pixels: Uint8Array,
  width: number,
  stride: number,
  channel: number
) {
  // At the last half-texel from a pole, a full turn covers only a tiny cap.
  function contrast(row: number, x: number) {
    const at = (col: number) => pixels[(row * width + (col % width)) * stride + channel] ?? 0;
    return Math.abs(at(x) - at(x + 1));
  }
  const ring = (row: number) =>
    Array.from({ length: width }, (_, x) => contrast(row, x)).reduce((a, b) => a + b);
  const equator = ring(width / 4);
  expect(equator).toBeGreaterThan(width);
  expect(ring(0)).toBeLessThan(equator / 10);
  expect(ring(width / 2 - 1)).toBeLessThan(equator / 10);
  let seam = 0;
  let adjacent = 0;
  for (let row = 0; row < width / 2; row++) {
    seam += contrast(row, width - 1);
    adjacent += contrast(row, width - 2) + contrast(row, 0);
  }
  expect(seam).toBeLessThan(adjacent);
}

describe('giant atmosphere', () => {
  it('reproduces the bed and two distinct masks from one seed', () => {
    const seed = 'first-light-v1:giant';
    const maps = cloudMap(seed, 64);
    expect(maps.color).toHaveLength(64 * 32 * 4);
    expect(maps.decks).toHaveLength(64 * 32 * 4);
    const other = cloudMap('other', 64);
    expect(other.color).not.toEqual(maps.color);
    expect(other.decks).not.toEqual(maps.decks);
    expect(cloudMap(seed, 64)).toEqual(maps);
    expect(() => cloudMap(seed, 63)).toThrow(RangeError);
    const banks = maps.decks.filter((_, i) => i % 4 === 0);
    const veils = maps.decks.filter((_, i) => i % 4 === 1);
    expect(banks).not.toEqual(veils);
    for (const mask of [banks, veils]) {
      expect(Math.min(...mask)).toBe(0);
      expect(Math.max(...mask)).toBeGreaterThan(220);
    }
  });

  it('keeps broad banks below a broken veil with clear gaps through both layers', () => {
    const { decks } = cloudMap('first-light-v1:giant', 512);
    let banks = 0;
    let veils = 0;
    let gaps = 0;
    for (let k = 0; k < decks.length; k += 4) {
      const low = decks[k] ?? 0;
      const high = decks[k + 1] ?? 0;
      if (low >= 128) banks++;
      if (high >= 128) veils++;
      if (low === 0 && high === 0) gaps++;
    }
    // Sample the masks before camera projection, opacity and lighting.
    const samples = decks.length / 4;
    expect(banks / samples).toBeGreaterThan(0.3);
    expect(veils / samples).toBeGreaterThan(0.09);
    expect(banks).toBeGreaterThan(2 * veils);
    expect(gaps / samples).toBeGreaterThan(0.1);
  });

  it('converges at both poles and wraps across the meridian on every deck', () => {
    const width = 512;
    const { color, decks } = cloudMap('first-light-v1:giant', width);
    expectContinuousSphere(color, width, 4, 0);
    expectContinuousSphere(decks, width, 4, 0);
    expectContinuousSphere(decks, width, 4, 1);
  });

  it('maps coverage to surface area even beyond the original clipped masks', () => {
    const width = 512;
    const { decks, shifts } = cloudMap('first-light-v1:giant', width);
    for (const [channel, curve] of [shifts.banks, shifts.veil].entries()) {
      expect(curve).toHaveLength(101);
      expect(curve.every((v, i) => i === 0 || v >= (curve[i - 1] ?? 0))).toBe(true);
      for (const percent of [0, 5, 25, 50, 90, 100]) {
        const shift = curve[percent] ?? NaN;
        let total = 0;
        let covered = 0;
        for (let row = 0; row < width / 2; row++) {
          const area = Math.sin(((row + 0.5) * 2 * Math.PI) / width);
          for (let col = 0; col < width; col++) {
            const k = 4 * (row * width + col) + channel;
            const mask = (decks[k] ?? 0) / 255;
            const overflow = ((decks[k + 2] ?? 0) - 128) / overflowScale;
            total += area;
            if (mask + overflow + shift >= 0.5) covered += area;
          }
        }
        expect(Math.abs((covered / total) * 100 - percent)).toBeLessThan(1);
      }
    }
  });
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
    expectContinuousSphere(color, width, 4, 0);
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
