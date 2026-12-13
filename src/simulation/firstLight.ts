import { auToKm, orbitalPeriodDays, surfaceGravityMps2 } from './orbitalPhysics.ts';

const seed = 'first-light-v1';

function surfaceSeed(id: string): string {
  return `${seed}:${id}`;
}

export const firstLight = {
  seed,
  bodies: {
    star: { kind: 'solar-star', massSolar: 1, radiusSolar: 1 },
    rock: {
      kind: 'hot-rock',
      massEarth: 0.65,
      radiusEarth: 0.88,
      orbit: { parentId: 'star', distanceAu: 0.35, phaseDegrees: 25 },
      exposure: {
        material: 'dark-outcrop',
        distribution: 'band',
        maskSeed: `${surfaceSeed('rock')}:outcrops`,
      },
    },
    ocean: {
      kind: 'ocean-world',
      massEarth: 1.6,
      radiusEarth: 1.2,
      orbit: { parentId: 'star', distanceAu: 1.08, phaseDegrees: 145 },
    },
    giant: {
      kind: 'ringed-giant',
      massEarth: 95,
      radiusEarth: 9.4,
      orbit: { parentId: 'star', distanceAu: 5.2, phaseDegrees: 285 },
    },
    ice: {
      kind: 'icy-moon',
      massEarth: 0.025,
      radiusEarth: 0.32,
      orbit: { parentId: 'giant', distanceKm: 600_000, phaseDegrees: 340 },
    },
  },
  belt: { parentId: 'star', innerRadiusAu: 2.1, outerRadiusAu: 3.2 },
} as const;

export type FirstLightBodyId = keyof typeof firstLight.bodies;

export function measurementsFor(id: Exclude<FirstLightBodyId, 'star'>) {
  const body = firstLight.bodies[id];
  const { orbit } = body;
  const parent = firstLight.bodies[orbit.parentId];
  const distanceKm = 'distanceAu' in orbit ? auToKm(orbit.distanceAu) : orbit.distanceKm;

  return {
    gravityMps2: surfaceGravityMps2(body),
    periodDays: orbitalPeriodDays(body, parent, distanceKm),
  };
}

// Only project observable properties. The test control neutralizes the material alone.
export function surfaceInputs(
  bodies: typeof firstLight.bodies,
  id: FirstLightBodyId,
  includeExposure = true
) {
  const body = bodies[id];
  return {
    kind: body.kind,
    radius: 'radiusSolar' in body ? { solar: body.radiusSolar } : { earth: body.radiusEarth },
    surfaceSeed: surfaceSeed(id),
    exposure: includeExposure && 'exposure' in body ? body.exposure : null,
  };
}
