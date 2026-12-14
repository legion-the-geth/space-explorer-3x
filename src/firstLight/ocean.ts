import { SeededRandom } from '../game/generation/SeededRandom';
import { volumeNoise } from './noise';

// A repeatable 3D lattice lets small slopes follow the sphere independently
// of the resolution and polar distortion of the current map.
export const slopeSize = 64;

export function slopeVolume(seed: string) {
  const random = new SeededRandom(seed + ':micro-slopes');
  const data = new Uint8Array(slopeSize ** 3 * 4);
  for (let i = 0; i < data.length; i++) data[i] = random.random() * 256;
  return data;
}

// Backtrace dye around local axes on the globe. Each rotation fades to zero
// at the edge of its own patch, independently of the UV seam.
export function oceanField(seed: string) {
  const random = new SeededRandom(seed);
  const noise = volumeNoise(random);
  const eddies = Array.from({ length: 32 }, (_, i) => {
    const y = (2 * i + 1) / 32 - 1;
    const r = Math.sqrt(1 - y * y);
    const angle = 2.4 * i + random.range(-0.2, 0.2);
    return {
      x: r * Math.cos(angle),
      y,
      z: r * Math.sin(angle),
      radius: random.range(0.032, 0.164),
      twist: random.range(2.4, 7.8) * (i % 2 ? 1 : -1),
    };
  });

  return (x: number, y: number, z: number) => {
    let a = x;
    let b = y;
    let c = z;
    let thread = 0;
    for (let scale = 256; scale >= 4; scale /= 2) {
      const u = a * scale;
      const v = b * scale;
      const w = c * scale;
      const flow = noise(u, v, w);
      a += (0.22 * noise(u + 13, v, w)) / scale;
      b += (0.18 * flow) / scale;
      c += (0.22 * noise(u, v + 51, w)) / scale;
      thread = 0.82 * thread + flow;
    }
    const length = Math.sqrt(a * a + b * b + c * c);
    a /= length;
    b /= length;
    c /= length;
    for (const axis of eddies) {
      const dot = a * axis.x + b * axis.y + c * axis.z;
      const falloff = 1 - (1 - dot) / axis.radius;
      if (falloff <= 0) continue;
      const angle = axis.twist * falloff ** 3;
      const s = Math.sin(angle);
      const k = Math.cos(angle);
      const d = dot * (1 - k);
      const nextA = a * k + (axis.y * c - axis.z * b) * s + axis.x * d;
      const nextB = b * k + (axis.z * a - axis.x * c) * s + axis.y * d;
      c = c * k + (axis.x * b - axis.y * a) * s + axis.z * d;
      a = nextA;
      b = nextB;
    }

    const basin = noise(3 * a, 3 * b, 3 * c);
    const stream = noise(4 * a, 7 * b, 5 * c);
    const ribbon = noise(8 * a, 25 * b, 10 * c);
    const strands = noise(17 * a, 67 * b, 22 * c) + 0.64 * noise(39 * a, 151 * b, 44 * c);
    const pigment = 0.34 + 0.15 * basin + 0.27 * stream + 0.17 * ribbon;
    const depth = noise(3 * x + 17, 3 * y, 3 * z);
    return pigment + 0.13 * depth + 0.055 * thread + (0.045 + 0.21 * pigment) * strands;
  };
}

// Linear RGBA. Red holds dye, GBA hold independent fine-scale slope samples.
// The shader can move the glitter without drifting the currents or re-baking.
export function oceanMap(seed: string, width: number) {
  if (!Number.isInteger(width) || width < 2 || width % 2)
    throw new RangeError('Invalid ocean width');
  const field = oceanField(seed);
  const noise = volumeNoise(new SeededRandom(seed + ':ripples'));
  const step = (2 * Math.PI) / width;
  const data = new Uint8ClampedArray(width * width * 2);
  for (let j = 0; j < width / 2; j++) {
    const latitude = (j + 0.5) * step - Math.PI / 2;
    const r = Math.cos(latitude);
    const y = Math.sin(latitude);
    for (let i = 0; i < width; i++) {
      const x = -r * Math.cos((i + 0.5) * step);
      const z = r * Math.sin((i + 0.5) * step);
      const k = 4 * (j * width + i);
      data[k] = 255 * field(x, y, z);
      data[k + 1] = 127.5 * (1 + noise(x * 118, y * 252, z * 164));
      data[k + 2] = 127.5 * (1 + noise(x * 166, y * 307, z * 113));
      data[k + 3] = 127.5 * (1 + noise(x * 88, y * 179, z * 90));
    }
  }
  return new Uint8Array(data.buffer);
}
