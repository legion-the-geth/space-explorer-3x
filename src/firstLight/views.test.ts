import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { sunlight } from './geometry';
import { ringAxis } from './materials';
import { giantViews, isGiantView } from './views';

const degrees = 180 / Math.PI;
const star = new Vector3(...sunlight);

it('keeps every comparison viewpoint inside the zoom range of the giant', () => {
  for (const position of Object.values(giantViews)) {
    expect(position.length()).toBeGreaterThanOrEqual(4);
    expect(position.length()).toBeLessThanOrEqual(60);
  }
  expect(isGiantView('anneaux-sud')).toBe(true);
  expect(isGiantView('toString')).toBe(false);
  expect(isGiantView(null)).toBe(false);
});

it('crosses the ring plane and lets the terminator cross the disk', () => {
  const elevation = (position: Vector3) =>
    Math.asin(position.clone().normalize().dot(ringAxis)) * degrees;
  expect(elevation(giantViews['anneaux-nord'])).toBeCloseTo(4, 6);
  expect(elevation(giantViews['anneaux-sud'])).toBeCloseTo(-4, 6);
  expect(giantViews.aube.angleTo(star) * degrees).toBeCloseTo(68, 6);
  expect(giantViews.ouverture.toArray()).toEqual([-0.19, -0.054, expect.closeTo(12.28, 1)]);
});
