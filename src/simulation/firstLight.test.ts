import { describe, expect, it } from 'vitest';
import { firstLight, measurementsFor, surfaceInputs, type FirstLightBodyId } from './firstLight';
import { auToKm, kmToAu, orbitalPeriodDays, surfaceGravityMps2 } from './orbitalPhysics';

const { bodies, belt } = firstLight;

describe('orbital physics', () => {
  it('matches Earth gravity and the Earth–Sun year within 1%', () => {
    const earth = { massEarth: 1, radiusEarth: 1 };
    const period = orbitalPeriodDays(earth, { massSolar: 1 }, auToKm(1));
    expect(Math.abs(surfaceGravityMps2(earth) / 9.81 - 1)).toBeLessThan(0.01);
    expect(Math.abs(period / 365.25 - 1)).toBeLessThan(0.01);
  });

  it('converts between astronomical units and kilometers', () => {
    expect(auToKm(1)).toBe(149_597_870.7);
    expect(kmToAu(149_597_870.7)).toBe(1);
    expect(auToKm(kmToAu(600_000))).toBeCloseTo(600_000, 6);
  });
});

describe('First Light', () => {
  it('places the belt between the ocean world and the giant', () => {
    expect(belt).toEqual({ parentId: 'star', innerRadiusAu: 2.1, outerRadiusAu: 3.2 });
    expect(belt.innerRadiusAu).toBeGreaterThan(bodies.ocean.orbit.distanceAu);
    expect(belt.outerRadiusAu).toBeLessThan(bodies.giant.orbit.distanceAu);
  });

  it('keeps the icy moon in a local orbit around the giant', () => {
    expect(bodies.ice.orbit).toEqual({ parentId: 'giant', distanceKm: 600_000, phaseDegrees: 340 });
    expect(bodies.giant.orbit.parentId).toBe('star');
    expect(bodies.giant.orbit.phaseDegrees).toBe(285);
  });

  it.each([
    ['rock', 8.243, 75.631],
    ['ocean', 10.911, 409.952],
    ['giant', 10.558, 4330.534],
    ['ice', 2.398, 5.492],
  ] as const)('computes gravity and period for %s', (id, gravity, period) => {
    const result = measurementsFor(id);
    expect(result.gravityMps2).toBeCloseTo(gravity, 3);
    expect(result.periodDays).toBeCloseTo(period, 3);
  });

  it('assigns independent, versioned surface seeds even when bodies are reordered', () => {
    const ids: FirstLightBodyId[] = ['star', 'rock', 'ocean', 'giant', 'ice'];
    const { ice, giant, ocean, rock, star } = bodies;
    const reversed = { ice, giant, ocean, rock, star };
    expect(Object.keys(bodies).sort()).toEqual([...ids].sort());
    const inputs = ids.map((id) => surfaceInputs(bodies, id));
    const reordered = [...ids].reverse().map((id) => surfaceInputs(reversed, id));
    expect(reordered.reverse()).toEqual(inputs);
    expect(inputs.map((input) => input.surfaceSeed)).toEqual(
      ids.map((id) => `first-light-v1:${id}`)
    );
  });

  it('keeps buried data out of A/C and neutralizes only the exposed material in B', () => {
    const normal = { ...bodies, rock: { ...bodies.rock, buriedAmount: 0 } };
    const changed = { ...bodies, rock: { ...bodies.rock, buriedAmount: 100 } };
    const a = surfaceInputs(normal, 'rock');
    const b = surfaceInputs(normal, 'rock', false);
    const c = surfaceInputs(changed, 'rock');

    expect(a.exposure).toEqual({
      material: 'dark-outcrop',
      distribution: 'band',
      maskSeed: 'first-light-v1:rock:outcrops',
    });
    expect(a).not.toHaveProperty('buriedAmount');
    expect(c).toStrictEqual(a);
    expect(b).toStrictEqual({ ...a, exposure: null });
    expect(surfaceInputs(bodies, 'ice').exposure).toBeNull();
  });
});
