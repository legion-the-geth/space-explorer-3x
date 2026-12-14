import { SeededRandom } from '../game/generation/SeededRandom';

const tau = Math.PI * 2;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);

function sample(values: ArrayLike<number>, index: number) {
  const value = values[index];
  if (value === undefined) throw new RangeError('Invalid ice sample index');
  return value;
}

// Interpolate lattice values in local XYZ so the field has no polar axis.
function iceNoise(random: SeededRandom) {
  const values = Float32Array.from({ length: 65536 }, () => random.random() * 2 - 1);
  const at = (i: number) => values[i & 65535] ?? 0;
  const row = (k: number, u: number) => at(k) * (1 - u) + at(k + 1) * u;
  return (x: number, y: number, z: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const u = smooth(x - ix);
    const v = smooth(y - iy);
    const w = smooth(z - iz);
    const i = ix + iy * 157 + iz * 7919;
    return (
      (row(i, u) * (1 - v) + row(i + 157, u) * v) * (1 - w) +
      (row(i + 7919, u) * (1 - v) + row(i + 7919 + 157, u) * v) * w
    );
  };
}

function plateField(random: SeededRandom) {
  // Jitter a Fibonacci sphere to keep broad, irregular facets at all latitudes.
  const count = 440;
  const candidates = Array.from({ length: count }, (_, i) => {
    const latitudeY = (2 * i + 1) / count - 1;
    const radius = Math.sqrt(1 - latitudeY ** 2);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    const x = radius * Math.cos(angle) + random.range(-0.137, 0.137);
    const y = latitudeY + random.range(-0.137, 0.137);
    const z = radius * Math.sin(angle) + random.range(-0.137, 0.137);
    const length = Math.hypot(x, y, z);
    return {
      x: x / length,
      y: y / length,
      z: z / length,
      tiltX: random.range(-0.105, 0.105),
      tiltY: random.range(-0.105, 0.105),
      tiltZ: random.range(-0.105, 0.105),
      tone: random.random(),
      frost: random.random(),
    };
  });

  // Nearly coincident centres would turn a hairline crack into a luminous patch.
  const plates: typeof candidates = [];
  for (const p of candidates) {
    if (plates.every((q) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2 >= 0.065 ** 2)) {
      plates.push(p);
    }
  }

  // Cache a conservative shortlist per cube. From its centre to any point
  // inside it, the gap between two distances can change by at most one diagonal.
  const scale = 10;
  const offset = scale + 1; // Allow for the displacement of the noise field.
  const stride = 2 * offset;
  const buckets = new Array<typeof plates>(stride ** 3);
  const distances = new Float64Array(count);
  const nearby = (x: number, y: number, z: number) => {
    const i = Math.floor(x * scale);
    const j = Math.floor(y * scale);
    const k = Math.floor(z * scale);
    const key = i + offset + stride * (j + offset + stride * (k + offset));
    const cached = buckets[key];
    if (cached) return cached;
    let first = Infinity;
    let second = Infinity;
    let n = 0;
    for (const p of plates) {
      const distance =
        (p.x - (i + 0.5) / scale) ** 2 +
        (p.y - (j + 0.5) / scale) ** 2 +
        (p.z - (k + 0.5) / scale) ** 2;
      distances[n++] = distance;
      second = Math.min(second, Math.max(first, distance));
      first = Math.min(first, distance);
    }
    const limit = (Math.sqrt(second) + Math.sqrt(3) / scale) ** 2;
    const nearby = plates.filter((_, n) => sample(distances, n) <= limit);
    buckets[key] = nearby;
    return nearby;
  };
  return { nearby, count: plates.length };
}

type IceSample = {
  x: number;
  y: number;
  z: number;
  grain: number;
  drift: number;
  fine: number;
  edge: number;
  tilt: number;
  plate: { tone: number; frost: number };
  noise: ReturnType<typeof iceNoise>;
};
type IceLayers = { color: Uint8ClampedArray; detail: Uint8ClampedArray; relief: Float32Array };

// RGBA: sRGB ice + emission mask, linear object-space normal + roughness.
export function bakeIce(
  seed: string,
  width: number,
  edges: 'natural' | 'sharp' | 'none',
  paint: (point: IceSample, layers: IceLayers, n: number) => void
) {
  if (!Number.isInteger(width) || width < 2 || width % 2) {
    throw new RangeError('Ice map width must be a positive even integer');
  }
  const random = new SeededRandom(seed);
  // Keep the reference count and noise sequence even when geometry supplies the plates.
  const { nearby, count } = plateField(random);
  const neutral = { tone: 0.5, frost: 0.5 };
  const noise = iceNoise(random);
  const height = width / 2;
  const color = new Uint8ClampedArray(width * height * 4);
  const detail = new Uint8ClampedArray(color.length);
  const relief = new Float32Array(width * height);
  const layers = { color, detail, relief };
  const sharp = edges === 'sharp';
  const step = tau / width;
  // SphereGeometry uses -X at u=0, +Z at u=0.25 and +Y at v=1.
  const cos = Float64Array.from({ length: width }, (_, i) => Math.cos((i + 0.5) * step));
  const sin = Float64Array.from({ length: width }, (_, i) => Math.sin((i + 0.5) * step));
  for (let j = 0; j < height; j++) {
    const latitude = (j + 0.5) * step - Math.PI / 2;
    const radius = Math.cos(latitude);
    const y = Math.sin(latitude);
    for (let i = 0; i < width; i++) {
      const x = -radius * sample(cos, i);
      const z = radius * sample(sin, i);
      const grain = noise(112 * x, 112 * y, 112 * z);
      const drift = noise(17 * x, 17 * y, 17 * z);
      const fine = noise(53 * x, 53 * y, 53 * z);
      if (edges === 'none') {
        // Infinite edge distance makes the ridge, occlusion and emission masks vanish.
        paint(
          { x, y, z, grain, drift, fine, edge: Infinity, tilt: 0, plate: neutral, noise },
          layers,
          j * width + i
        );
        continue;
      }
      const px = sharp ? x + 0.0014 * drift + 0.0007 * grain : x + 0.012 * drift + 0.003 * grain;
      const py = sharp ? y + 0.0011 * fine - 0.0004 * grain : y + 0.009 * fine - 0.002 * grain;
      const pz = sharp
        ? z + 0.0016 * noise(21 * z, 21 * x, 21 * y) - 0.0006 * fine
        : z + 0.013 * noise(21 * z, 21 * x, 21 * y) - 0.004 * fine;
      const cells = nearby(px, py, pz);
      let plate = cells[0];
      let first = Infinity;
      let second = Infinity;
      for (const cell of cells) {
        const d = (px - cell.x) ** 2 + (py - cell.y) ** 2 + (pz - cell.z) ** 2;
        if (d < first) {
          second = first;
          first = d;
          plate = cell;
        } else second = Math.min(second, d);
      }

      if (!plate || !Number.isFinite(second)) throw new Error('Missing ice plate neighbours');
      const edge = Math.sqrt(second) - Math.sqrt(first);
      const tilt =
        (x - plate.x) * plate.tiltX + (y - plate.y) * plate.tiltY + (z - plate.z) * plate.tiltZ;
      paint({ x, y, z, grain, drift, fine, edge, tilt, plate, noise }, layers, j * width + i);
    }
  }

  writeNormals(relief, detail, cos, sin);
  return { count, color: new Uint8Array(color.buffer), detail: new Uint8Array(detail.buffer) };
}

export function iceMap(seed: string, width: number) {
  const { color, detail } = bakeIce(
    seed,
    width,
    'natural',
    ({ x, y, z, grain, drift, fine, edge, tilt, plate, noise }, { color, detail, relief }, n) => {
      const crack = Math.exp(-edge * 285);
      const ridge = Math.exp(-(((edge - 0.012) / 0.007) ** 2));
      const frost = clamp(plate.frost + drift * 0.32 + fine * 0.12 + ridge * 0.32);
      const k = n * 4;
      relief[n] =
        tilt * smooth(clamp(edge / 0.068)) +
        0.0013 * ridge -
        0.0024 * crack +
        0.00055 * drift +
        frost * (0.00045 * fine + 0.00021 * grain);
      const occlusion = 1 - 0.72 * crack;
      const value =
        (0.55 + 0.32 * plate.tone + 0.1 * frost + 0.031 * fine + 0.024 * grain + 0.12 * ridge) *
        occlusion;
      color[k] = (196 + 26 * frost) * value;
      color[k + 1] = (228 + 12 * frost) * value;
      color[k + 2] = 255 * value;
      color[k + 3] =
        255 * (crack + 0.11 * Math.exp(-edge * 32)) * clamp(0.18 + noise(3 * x, 3 * y, 3 * z));
      detail[k + 3] = 255 * (0.17 + 0.66 * frost);
    }
  );
  return { color, detail };
}

function writeNormals(
  relief: Float32Array,
  detail: Uint8ClampedArray,
  cos: Float64Array,
  sin: Float64Array
) {
  const width = cos.length;
  const height = width / 2;
  const step = tau / width;
  // Differentiate in arc lengths. A step past either pole re-enters the
  // same row half a turn away. Store object-space normals, even at the seam.
  for (let j = 0; j < height; j++) {
    const latitude = (j + 0.5) * step - Math.PI / 2;
    const radius = Math.cos(latitude);
    const y = Math.sin(latitude);
    for (let i = 0; i < width; i++) {
      const n = j * width + i;
      const opposite = j * width + ((i + width / 2) % width);
      const east = sample(relief, i === width - 1 ? n + 1 - width : n + 1);
      const west = sample(relief, i === 0 ? n - 1 + width : n - 1);
      const north = sample(relief, j === height - 1 ? opposite : n + width);
      const south = sample(relief, j === 0 ? opposite : n - width);
      const du = (east - west) / (2 * step * radius);
      const dv = (north - south) / (2 * step);
      const length = Math.sqrt(1 + du * du + dv * dv);
      const r = radius + y * dv;
      const c = sample(cos, i);
      const s = sample(sin, i);
      detail[n * 4] = 127.5 * (1 + (-r * c - du * s) / length);
      detail[n * 4 + 1] = 127.5 * (1 + (y - dv * radius) / length);
      detail[n * 4 + 2] = 127.5 * (1 + (r * s - du * c) / length);
    }
  }
}
