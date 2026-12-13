import { SeededRandom } from '../game/generation/SeededRandom';

// Periodic value noise. Each octave wraps at the same meridian.
function noiseField(random: SeededRandom) {
  const table = Float32Array.from({ length: 256 * 256 }, () => random.random() * 2 - 1);
  return (x: number, y: number, period: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const u = x - ix;
    const v = y - iy;
    const a = u * u * (3 - 2 * u);
    const b = v * v * (3 - 2 * v);
    const left = ix & (period - 1) & 255;
    const right = (ix + 1) & (period - 1) & 255;
    const bottom = (iy & 255) << 8;
    const top = ((iy + 1) & 255) << 8;
    return (
      ((table[bottom + left] ?? 0) * (1 - a) + (table[bottom + right] ?? 0) * a) * (1 - b) +
      ((table[top + left] ?? 0) * (1 - a) + (table[top + right] ?? 0) * a) * b
    );
  };
}

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}

// Advect fine filaments through broader currents, then wind them into a storm.
export function cloudMap(seed: string, width: number) {
  const rng = new SeededRandom(seed);
  const noise = noiseField(rng);
  const height = width / 2;
  const data = new Uint8ClampedArray(width * height * 4);
  const tau = 2 * Math.PI;
  for (let j = 0; j < height; j++) {
    const lat = ((j + 0.5) / height - 0.5) * Math.PI;
    const taper = Math.cos(lat);
    for (let i = 0; i < width; i++) {
      const longitude = ((i + 0.5) / width - 0.25) * tau;
      let x = longitude;
      let y = lat;
      const dx = (x - 0.51) * 0.63;
      const dy = y - 0.41;
      const d = dx * dx + dy * dy;
      const eddy = noise(x * 13, y * 24, 128) + 0.32 * noise(x * 41, y * 93, 256);
      const twist = (5.4 + 0.28 * eddy) * Math.exp(-d * 29);
      const c = Math.cos(twist);
      const s = Math.sin(twist);
      x += ((c - 1) * dx - s * dy) / 0.63;
      y += (c - 1) * dy + s * dx;

      // Backtrace from small to large eddies to break up the band edges.
      let detail = 0;
      for (let period = 2048; period >= 8; period /= 2) {
        const u = (x * period) / tau;
        const v = (y * period) / Math.PI;
        const flow = noise(u, v, period);
        const amplitude = taper / period;
        x += noise(u + 13, v + 53, period) * amplitude * 2.4;
        y += flow * amplitude * 1.13;
        detail = detail * 0.82 + flow * taper;
      }
      const stripe = Math.sin(43 * y + 1.5 * Math.sin(13 * y) + 0.75 * detail);
      const thread = Math.sin(y * 239 + 2.3 * detail);
      const light = clamp(
        0.52 + 0.32 * stripe + 0.14 * Math.sin(y * 99) + 0.09 * detail + 0.09 * thread
      );
      const blue = clamp((Math.sin(y * 18 + 1.1) - 0.54 + 0.09 * detail - Math.exp(-d * 16)) * 2.2);
      const cream = light ** 2;
      const k = 4 * (j * width + i);
      data[k] = (139 + 127 * light) * (1 - blue) + blue * (13 + 89 * light);
      data[k + 1] = 62 + 113 * light + 68 * cream - blue * (9 + 32 * cream);
      data[k + 2] = 29 + 55 * light + 132 * cream + blue * (33 + 14 * light);
      data[k + 3] = 255;
    }
  }
  return new Uint8Array(data.buffer);
}

// The two closest jittered cells define a plate and the distance to its edge.
export function iceMap(seed: string, width: number) {
  const rng = new SeededRandom(seed);
  const noise = noiseField(rng);
  const height = width / 2;
  const data = new Uint8ClampedArray(width * height * 4);
  const count = 32;
  const cells = Array.from({ length: count ** 2 }, () => ({
    x: rng.range(0.06, 0.94),
    y: rng.range(0.06, 0.94),
    tone: rng.random(),
  }));
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const u = ((i + 0.5) * count) / width;
      const v = ((j + 0.5) * count) / width;
      const fine = noise(u * 16, v * 16, count * 16);
      const offset = noise(u * 4, v * 4, count * 4) * 0.058 + fine * 0.018;
      const x = u + offset;
      const y = v + 0.12 * noise(u * 2, v * 2, count * 2) - offset;
      let first = Infinity;
      let second = Infinity;
      let tone = 0;
      let slope = 0;
      for (let cy = Math.floor(y) - 1; cy <= Math.floor(y) + 1; cy++) {
        for (let cx = Math.floor(x) - 1; cx <= Math.floor(x) + 1; cx++) {
          const cell = cells[(cx & 31) + (cy & 31) * count];
          if (!cell) continue;
          const dx = x - cx - cell.x;
          const dy = y - cy - cell.y;
          const distance = dx * dx + dy * dy;
          if (distance < first) {
            second = first;
            first = distance;
            tone = cell.tone;
            slope = dx * (tone - 0.5) + dy * (cell.x - 0.5);
          } else second = Math.min(second, distance);
        }
      }
      const edge = Math.sqrt(second) - Math.sqrt(first);
      const crack = Math.exp(-edge * 51);
      const ridge = Math.exp(-Math.abs(edge - 0.05) * 55);
      const value =
        (0.53 + 0.46 * tone + 0.38 * slope + 0.03 * fine + 0.22 * ridge) * (1 - 0.82 * crack);
      const k = (j * width + i) * 4;
      data[k] = 220 * value;
      data[k + 1] = 239 * value;
      data[k + 2] = 255 * value;
      data[k + 3] =
        255 * (crack + 0.13 * Math.exp(-edge * 7)) * clamp(0.14 + noise(u * 0.5, v * 0.5, 16));
    }
  }
  return new Uint8Array(data.buffer);
}
