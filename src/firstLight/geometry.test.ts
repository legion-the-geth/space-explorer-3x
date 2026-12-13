import { expect, it } from 'vitest';
import { initialCamera, moonDistance, moonRadius, sunlight } from './geometry';

it('frames a crescent from outside the moon, looking back at the giant', () => {
  const [x, y, z] = initialCamera;
  const dz = z - moonDistance;
  const distance = Math.hypot(x, y, dz);
  expect(distance).toBeGreaterThan(moonRadius);
  const cosPhase = (x * sunlight[0] + y * sunlight[1] + dz * sunlight[2]) / distance;
  const litFraction = (1 + cosPhase) / 2;
  expect(litFraction).toBeGreaterThan(0.15);
  expect(litFraction).toBeLessThan(0.25);
});
