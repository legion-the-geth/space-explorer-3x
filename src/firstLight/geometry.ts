import { firstLight } from '../simulation/firstLight';
import { EARTH_RADIUS_KM } from '../simulation/orbitalPhysics';

const { giant, ice } = firstLight.bodies;
const radians = Math.PI / 180;
const phase = (giant.orbit.phaseDegrees + 180 - ice.orbit.phaseDegrees) * radians;
const roll = 23 * radians;

// Local frame: one giant radius, +Z towards the moon. Roll frames the crescent.
export const moonDistance = ice.orbit.distanceKm / (giant.radiusEarth * EARTH_RADIUS_KM);
export const moonRadius = ice.radiusEarth / giant.radiusEarth;
export const sunlight = [
  Math.sin(phase) * Math.cos(roll),
  Math.sin(phase) * Math.sin(roll),
  Math.cos(phase),
] as const;
export const initialCamera = [-0.19, -0.054, moonDistance + 2.26] as const;
