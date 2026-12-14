import { SeededRandom } from '../game/generation/SeededRandom';
import { iceVariantMap } from './iceVariants';
import { densityHistogram } from './cloudCoverage';

export function moonMap(seed: string, width: number) {
  const { count, color, detail } = iceVariantMap(seed, width, 'slabs');
  // Double the mean area relative to the reference ice cells (lab E ×2).
  return { color, detail, plateCount: Math.round(count / 2) };
}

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

// The polar caps use a tangent disk, so all meridians meet at a single sample.
function polarFlow(noise: ReturnType<typeof noiseField>, lon: number, lat: number) {
  const radius = Math.cos(lat);
  const angle = lon + Math.sign(lat) * 4.5 * Math.exp(-radius * radius * 15);
  let x = radius * Math.sin(angle);
  let z = radius * Math.cos(angle) + Math.sign(lat) * 4;
  let detail = 0;
  for (let frequency = 128; frequency >= 4; frequency /= 2) {
    const u = x * frequency;
    const v = z * frequency;
    const flow = noise(u, v, 256);
    x += (flow * 0.37) / frequency;
    z += (noise(u + 13, v + 53, 256) * 0.37) / frequency;
    detail = detail * 0.61 + flow;
  }
  return detail;
}

// Advect fine filaments through broader currents, then wind them into a storm.
export function cloudMap(seed: string, width: number) {
  if (!Number.isInteger(width) || width < 2 || width % 2)
    throw new RangeError('Invalid cloud width');
  const rng = new SeededRandom(seed);
  const noise = noiseField(rng);
  const height = width / 2;
  const data = new Uint8ClampedArray(width * height * 4);
  const decks = new Uint8ClampedArray(width * height * 4);
  const banks = densityHistogram();
  const veil = densityHistogram();
  const tau = 2 * Math.PI;
  for (let j = 0; j < height; j++) {
    const lat = ((j + 0.5) / height - 0.5) * Math.PI;
    const taper = Math.cos(lat);
    const blend = clamp((Math.abs(lat) - 0.97) / 0.39);
    const cap = blend * blend * (3 - 2 * blend);
    for (let i = 0; i < width; i++) {
      const longitude = ((i + 0.5) / width - 0.25) * tau;
      let x = longitude;
      let y = lat;
      const dx = (x - 0.51) * 0.63;
      const dy = y - 0.41;
      const d = dx * dx + dy * dy;
      const eddy = d < 1 ? noise(x * 13, y * 24, 128) + 0.32 * noise(x * 41, y * 93, 256) : 0;
      const twist = (5.4 + 0.28 * eddy) * Math.exp(-d * 29);
      const c = Math.cos(twist);
      const s = Math.sin(twist);
      x += ((c - 1) * dx - s * dy) / 0.63;
      y += (c - 1) * dy + s * dx;

      // Backtrace from small to large eddies to break up the band edges.
      let detail = 0;
      let billows = 0;
      for (let period = 2048; period >= 8; period /= 2) {
        const u = (x * period) / tau;
        const v = (y * period) / Math.PI;
        const flow = noise(u, v, period);
        const amplitude = taper / period;
        x += noise(u + 13, v + 53, period) * amplitude * 2.4;
        y += flow * amplitude * 1.13;
        detail = detail * 0.82 + flow * taper;
        if (period === 128) billows = detail;
      }
      if (cap > 0) {
        const polar = polarFlow(noise, longitude, lat);
        y += (lat + 0.042 * polar - y) * cap;
        detail += (polar - detail) * cap;
        billows += (polar - billows) * cap;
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

      // Favour broad currents over fine threads, keeping gaps between the jets.
      const bank = 0.41 * stripe + 0.33 * detail + 0.42 * billows + 0.17 * Math.sin(y * 99);
      const crest = Math.sin(y * 143 + 1.65 * detail + 0.55 * billows);
      const low = bank + 0.32;
      const high =
        0.57 * crest +
        0.14 * thread +
        0.25 * billows +
        0.27 * stripe +
        0.18 * Math.exp(-d * 14) -
        0.09;
      decks[k] = 255 * low;
      decks[k + 1] = 255 * high;
      // Each latitude row represents an area proportional to cos(latitude).
      decks[k + 2] = banks.record(low, taper);
      decks[k + 3] = veil.record(high, taper);
    }
  }
  return {
    color: new Uint8Array(data.buffer),
    decks: new Uint8Array(decks.buffer),
    shifts: { banks: banks.shifts(), veil: veil.shifts() },
  };
}
