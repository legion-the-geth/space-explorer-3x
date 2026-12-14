import { expect, it } from 'vitest';
import { altitudeLimits, higherClouds, referenceClouds } from './cloudSettings';
import { cloudControls } from './clouds';

it('doubles both reference heights without overwriting the chosen opacity or coverage', () => {
  const tuned = {
    ...referenceClouds,
    banks: { ...referenceClouds.banks, opacity: 82, coverage: 55 },
  };
  const raised = higherClouds(tuned);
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
