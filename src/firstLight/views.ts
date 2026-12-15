import { Vector3 } from 'three/webgpu';
import { initialCamera, sunlight } from './geometry';
import { ringAxis } from './materials';

// Comparison viewpoints around Auréon, all aimed at its centre, in giant radii.
// They only move the camera. Light, phase and measurements stay unchanged.
const star = new Vector3(...sunlight);
const opening = new Vector3(...initialCamera);
const degrees = Math.PI / 180;

function at(direction: Vector3, distance: number) {
  return direction.clone().normalize().multiplyScalar(distance);
}

// 68° from the star, lit from the left of the screen. In the offset framing of
// First Light, the terminator then crosses the visible part of the disk.
const dusk = new Vector3(0, 0, 1)
  .projectOnPlane(star)
  .normalize()
  .multiplyScalar(-Math.sin(68 * degrees))
  .addScaledVector(star, Math.cos(68 * degrees));
// The opening azimuth, a few degrees on either side of the ring plane.
const level = opening.clone().projectOnPlane(ringAxis).normalize();
function aside(sign: number) {
  return level
    .clone()
    .multiplyScalar(Math.cos(4 * degrees))
    .addScaledVector(ringAxis, sign * Math.sin(4 * degrees));
}

export const giantViews = {
  ouverture: opening,
  pres: at(opening.clone().normalize().addScaledVector(star, 0.35), 6.5),
  recul: at(opening, 22),
  aube: at(dusk, 14),
  'anneaux-nord': at(aside(1), 14),
  'anneaux-sud': at(aside(-1), 14),
} satisfies Record<string, Vector3>;

export type GiantView = keyof typeof giantViews;

export function isGiantView(name: string | null): name is GiantView {
  return name !== null && Object.hasOwn(giantViews, name);
}
