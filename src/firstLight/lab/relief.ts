// Centred unit sphere. Tangent rays hit the limb before the equatorial plane.
// Use CSS pixels throughout, independently of the GPU buffer and pixel ratio.
export function globeDiameter(distance: number, focalLength: number) {
  return (2 * focalLength) / Math.sqrt(distance * distance - 1);
}

export function globeDistance(diameter: number, focalLength: number) {
  return Math.hypot(1, (2 * focalLength) / diameter);
}

// Join the constant and proportional parts with matching slopes over the
// last 10% at either end. No time-based smoothing, even while zooming.
function easeLimit(delta: number, width: number) {
  if (delta <= 0) return 0;
  if (delta >= width) return delta;
  const t = delta / width;
  return delta * t * (2 - t);
}

export function adaptiveThickness(diameter: number) {
  // A seven-pixel radial column, bounded to 2–5% of the visual radius.
  const target = 7 / (diameter / 2);
  if (target < 0.022) return 0.02 + easeLimit(target - 0.02, 0.002);
  return 0.05 - easeLimit(0.05 - target, 0.005);
}
