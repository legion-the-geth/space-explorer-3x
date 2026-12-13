// JPL DE440, https://ssd.jpl.nasa.gov/astro_par.html
// Use GM in km³/s² directly to avoid converting relative masses through G.
const SUN_GM = 1.3271244004127942e11;
const EARTH_GM = 398_600.435507;
const KM_PER_AU = 149_597_870.7;
const SECONDS_PER_DAY = 86_400;

// Mean radius, https://ssd.jpl.nasa.gov/planets/phys_par.html
export const EARTH_RADIUS_KM = 6_371.0084;

export function auToKm(au: number): number {
  return au * KM_PER_AU;
}

export function kmToAu(km: number): number {
  return km / KM_PER_AU;
}

interface OrbitingBody {
  readonly massEarth: number;
  readonly radiusEarth: number;
}

type ParentMass = { readonly massSolar: number } | { readonly massEarth: number };

// Spherical bodies without rotation. For a gas giant, use its reference radius.
export function surfaceGravityMps2(body: OrbitingBody): number {
  const radiusKm = body.radiusEarth * EARTH_RADIUS_KM;
  return (EARTH_GM * body.massEarth * 1000) / radiusKm ** 2;
}

// Circular two-body orbit. The distance is measured between the two centers.
export function orbitalPeriodDays(
  body: OrbitingBody,
  parent: ParentMass,
  distanceKm: number
): number {
  const parentGM = 'massSolar' in parent ? parent.massSolar * SUN_GM : parent.massEarth * EARTH_GM;
  const totalGM = parentGM + body.massEarth * EARTH_GM;
  return (2 * Math.PI * Math.sqrt(distanceKm ** 3 / totalGM)) / SECONDS_PER_DAY;
}
