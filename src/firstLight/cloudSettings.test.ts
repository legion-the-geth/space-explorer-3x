import { Color } from 'three/webgpu';
import { expect, it } from 'vitest';
import {
  altitudeLimits,
  cottonClouds,
  higherClouds,
  referenceClouds,
  secondProfile,
} from './cloudSettings';
import { cloudControls } from './clouds';

it('doubles both reference heights without overwriting the chosen opacity, coverage or colors', () => {
  const tuned = {
    ...referenceClouds,
    banks: { ...referenceClouds.banks, opacity: 82, coverage: 55 },
    palette: { ...referenceClouds.palette, cool: new Color('#425e88') },
  };
  const raised = higherClouds(tuned);
  expect(raised.palette).toEqual(tuned.palette);
  expect(raised.banks).toEqual({ opacity: 82, coverage: 55, base: 12, top: 28 });
  expect(raised.veil).toEqual({ opacity: 68, coverage: 13, base: 34, top: 50 });
  expect(higherClouds(raised)).toEqual(raised);
  expect(altitudeLimits(raised, 'banks')).toEqual({
    minBase: 0,
    maxBase: 27,
    minTop: 13,
    maxTop: 33,
  });
  expect(altitudeLimits(raised, 'veil')).toEqual({
    minBase: 29,
    maxBase: 49,
    minTop: 35,
    maxTop: 80,
  });
});

it('updates three independent tints and restores the exact linear reference palette', () => {
  const clouds = cloudControls();
  const curve = new Float32Array(101);
  clouds.setCoverageCurves({ banks: curve, veil: curve });
  const palette = {
    warm: new Color('#b77135'),
    cool: new Color('#425e88'),
    veil: new Color('#879cb5'),
  };
  clouds.apply({ ...referenceClouds, palette });
  expect(clouds.palette.warm.value.getHexString()).toBe('b77135');
  expect(clouds.palette.cool.value.getHexString()).toBe('425e88');
  expect(clouds.palette.veil.value.getHexString()).toBe('879cb5');
  clouds.apply(referenceClouds);
  expect(clouds.palette.warm.value.toArray()).toEqual([0.94, 0.65, 0.41]);
  expect(clouds.palette.cool.value.toArray()).toEqual([0.075, 0.41, 0.55]);
  expect(clouds.palette.veil.value.toArray()).toEqual([1, 0.89, 0.73]);
});

it('tunes independent uniforms and restores the original masks without restarting the wind', () => {
  const clouds = cloudControls();
  clouds.phase.value = 0.3;
  const curve = new Float32Array(101).fill(0.5);
  clouds.setCoverageCurves({ banks: curve, veil: curve });
  clouds.apply({ ...referenceClouds, veil: { coverage: 60, opacity: 0, base: 25, top: 55 } });
  expect(clouds.banks.opacity.value).toBe(0.75);
  expect(clouds.banks.shift.value).toBe(0);
  expect(clouds.veil.shift.value).toBe(0.5);
  expect(clouds.veil.opacity.value).toBe(0);
  expect(clouds.veil.top.value).toBe(0.055);
  clouds.apply(referenceClouds);
  expect(clouds.veil.shift.value).toBe(0);
  expect(clouds.veil.base.value).toBe(0.017);
  expect(clouds.veil.opacity.value).toBe(0.68);
  expect(clouds.phase.value).toBe(0.3);
});

it('uses unrounded cotton altitudes for geometry and shadows without changing the preset or the winds', () => {
  const clouds = cloudControls();
  const curve = new Float32Array(101).fill(0.25);
  clouds.setCoverageCurves({ banks: curve, veil: curve });
  clouds.phase.value = 0.75;
  expect(cottonClouds.banks).toEqual({ opacity: 95, coverage: 30, base: 3, top: 10 });
  expect(cottonClouds.veil).toEqual({ opacity: 50, coverage: 20, base: 15, top: 20 });
  expect(cottonClouds.palette).toBe(secondProfile.palette);
  for (const scale of [1, 1.4, 2.5, 1.4, 1]) {
    clouds.apply(cottonClouds, scale);
    expect(clouds.banks.base.value).toBeCloseTo(0.003 * scale, 12);
    expect(clouds.banks.top.value).toBeCloseTo(0.01 * scale, 12);
    expect(clouds.veil.base.value).toBeCloseTo(0.015 * scale, 12);
    expect(clouds.veil.top.value).toBeCloseTo(0.02 * scale, 12);
    expect(clouds.banks.opacity.value).toBe(0.95);
    expect(clouds.veil.opacity.value).toBe(0.5);
    expect(clouds.banks.shift.value).toBe(0.25);
    expect(clouds.phase.value).toBe(0.75);
  }
});

it('keeps the favourite profile of 14 December inside the panel limits', () => {
  expect(secondProfile.banks).toEqual({ opacity: 95, coverage: 30, base: 5, top: 30 });
  expect(secondProfile.veil).toEqual({ opacity: 50, coverage: 20, base: 35, top: 60 });
  expect(secondProfile.palette).toBe(referenceClouds.palette);
  for (const id of ['banks', 'veil'] as const) {
    const limits = altitudeLimits(secondProfile, id);
    expect(secondProfile[id].base).toBeGreaterThanOrEqual(limits.minBase);
    expect(secondProfile[id].top).toBeLessThanOrEqual(limits.maxTop);
  }
});
