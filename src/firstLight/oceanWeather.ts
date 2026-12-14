import { SeededRandom } from '../game/generation/SeededRandom';
import { densityHistogram } from './cloudCoverage';
import { volumeNoise } from './noise';

const tau = Math.PI * 2;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const longitude = 0.23;
const latitude = 0.38;
export const cycloneAxis = [
  Math.sin(longitude) * Math.cos(latitude),
  Math.sin(latitude),
  Math.cos(longitude) * Math.cos(latitude),
] as const;
export const cycloneEdge = 0.89;
export const cycloneCore = cycloneEdge + 1 / 16;

// One storm on the lit shoulder of FL-01 c. Project onto its tangent plane
// so the eye and the arms have no dependency on the texture seam.
function spiral(x: number, y: number, z: number) {
  const east = x * Math.cos(longitude) - z * Math.sin(longitude);
  const forward = x * Math.sin(longitude) + z * Math.cos(longitude);
  const north = y * Math.cos(latitude) - forward * Math.sin(latitude);
  const radius = Math.hypot(east, north * 1.24);
  const angle = Math.atan2(north * 1.24, east) + 8.7 * Math.exp(-radius * 5.6);
  const arms = Math.cos(2 * angle) + 0.4 * Math.sin(3 * angle + radius * 9);
  const eye = clamp((radius - 0.014) * 44);
  const strands = Math.sin(8 * angle + radius * 23) + 0.65 * Math.cos(15 * angle);
  return eye * (0.285 + 0.145 * arms + 0.12 * Math.exp(-radius * 5) + 0.066 * strands);
}

export function weatherField(seed: string) {
  const noise = volumeNoise(new SeededRandom(seed + ':weather'));
  return (x: number, y: number, z: number) => {
    let a = x;
    let b = y;
    let c = z;
    let threads = 0;
    for (let scale = 192; scale >= 6; scale /= 2) {
      const u = a * scale;
      const v = b * scale;
      const w = c * scale;
      const drift = noise(u, v, w);
      threads = threads * 0.76 + drift;
      a += (0.21 * noise(u + 13, v, w)) / scale;
      b += (0.24 * drift) / scale;
      c += (0.21 * noise(u, v + 51, w)) / scale;
    }
    const bend = 0.16 * noise(a * 3, b * 4, c * 3 + 15);
    const front = noise(3 * a, 7 * (b + bend), 3 * c) + 0.36 * noise(8 * a, 17 * b, 8 * c);
    const alignment = x * cycloneAxis[0] + y * cycloneAxis[1] + z * cycloneAxis[2];
    const storm = clamp((alignment - cycloneEdge) / (cycloneCore - cycloneEdge));
    const filament = noise(9 * a, 92 * (b + bend * 0.45), 9 * c);
    const belt =
      0.22 + 0.32 * front + 0.12 * Math.exp(-60 * (front - 0.21) ** 2) + 0.081 * filament;
    let coverage = belt;
    if (storm > 0) {
      // Pin the eye to the rotation axis while keeping the arms turbulent.
      const t = clamp((1 - alignment) / 0.005);
      const warp = 0.54 * t * t * (3 - 2 * t);
      const arms = spiral(x + warp * (a - x), y + warp * (b - y), z + warp * (c - z));
      coverage += storm * (arms - belt);
    }

    // Independent scales break a front into domed towers and fraying edges.
    const cells = noise(x * 29, y * 29, z * 29);
    const tufts = noise(x * 81, y * 81, z * 81);
    const grain = noise(x * 191, y * 191, z * 191);
    const relief = 0.55 + cells * 0.39 + tufts * 0.24 + grain * 0.1;
    const density = coverage + 0.065 * threads + 0.07 * tufts + 0.045 * grain;
    return { density, relief, grain, tufts };
  };
}

export function weatherMap(seed: string, width: number) {
  if (!Number.isInteger(width) || width < 2 || width % 2)
    throw new RangeError('Invalid weather width');
  const field = weatherField(seed);
  const histogram = densityHistogram();
  const data = new Uint8ClampedArray(width * width * 2);
  const step = tau / width;
  for (let j = 0; j < width / 2; j++) {
    const latitude = (j + 0.5) * step - Math.PI / 2;
    const r = Math.cos(latitude);
    const y = Math.sin(latitude);
    for (let i = 0; i < width; i++) {
      const angle = (i + 0.5) * step;
      const sample = field(-r * Math.cos(angle), y, r * Math.sin(angle));
      const k = (j * width + i) * 4;
      data[k] = 255 * sample.density;
      data[k + 1] = 255 * sample.relief;
      data[k + 2] = 127.5 * (1 + sample.grain);
      data[k + 3] = 127.5 * (1 + sample.tufts);
      histogram.record((data[k] ?? 0) / 255, r);
    }
  }
  return { bytes: new Uint8Array(data.buffer), shifts: histogram.shifts() };
}
