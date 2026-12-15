import { describe, expect, it } from 'vitest';
import { adaptiveThickness, giantReliefScale, globeDiameter, globeDistance } from './relief';

describe('cloud relief in screen space', () => {
  it('projects the silhouette at the tangent to the sea, ignoring the cloud shell', () => {
    expect(globeDiameter(2, 300)).toBeCloseTo(600 * Math.tan(Math.PI / 6), 10);
  });

  it('recovers the same apparent sizes on wide and narrow canvases', () => {
    for (const [height, aspect] of [
      [810, 1.3],
      [445, 0.87],
      [1440, 1.5],
    ] as const) {
      const focalLength = height / (2 * Math.tan((6.7 * Math.PI) / (360 * Math.min(1, aspect))));
      for (const diameter of [700, 500, 280]) {
        const distance = globeDistance(diameter, focalLength);
        expect(globeDiameter(distance, focalLength)).toBeCloseTo(diameter, 10);
        expect(globeDiameter(distance, focalLength / 2)).toBeCloseTo(diameter / 2, 10);
      }
    }
  });

  it('tapers to the close and distant fixed settings and keeps about seven pixels between', () => {
    expect(adaptiveThickness(1400)).toBe(0.02);
    expect(adaptiveThickness(700)).toBe(0.02);
    expect(adaptiveThickness(500)).toBeCloseTo(0.028, 12);
    expect(adaptiveThickness(280)).toBe(0.05);
    expect(adaptiveThickness(90)).toBe(0.05);
    for (let d = 280; d <= 700; d++) {
      expect(Math.abs((adaptiveThickness(d) * d) / 2 - 7)).toBeLessThan(0.12);
    }
  });

  it('magnifies the two giant decks together with the same smooth zoom as the ocean', () => {
    for (const diameter of [1400, 700, 683, 500, 300, 280, 100]) {
      expect(giantReliefScale(diameter, 20) * 0.02).toBeCloseTo(adaptiveThickness(diameter), 12);
    }
    expect(giantReliefScale(500, 20)).toBeCloseTo(1.4, 12);
    expect(giantReliefScale(280, 20)).toBe(2.5);
  });

  it('caps the boost without compressing tall custom profiles', () => {
    for (const top of [10, 20, 25, 45, 50, 60, 80]) {
      expect(giantReliefScale(700, top)).toBe(1);
      expect(giantReliefScale(280, top) * top).toBeCloseTo(Math.max(top, Math.min(50, top * 2.5)));
      for (let d = 280; d < 700; d += 10) {
        expect(giantReliefScale(d, top)).toBeGreaterThanOrEqual(giantReliefScale(d + 10, top));
      }
    }
  });

  it('changes continuously and monotonically in both zoom directions', () => {
    for (let d = 260; d <= 720; d++) {
      const delta = adaptiveThickness(d) - adaptiveThickness(d + 1);
      expect(delta).toBeGreaterThanOrEqual(0);
      expect(delta).toBeLessThan(0.00025);
    }
    for (const d of [280, 700]) {
      expect(adaptiveThickness(d + 0.01)).toBeCloseTo(adaptiveThickness(d - 0.01), 8);
    }
  });
});
