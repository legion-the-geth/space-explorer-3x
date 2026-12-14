import { SeededRandom } from '../../game/generation/SeededRandom';
import { bakeIce, iceMap } from '../ice';
export type IceMode = 'A' | 'B' | 'C' | 'D' | 'E';
const clamp = (x: number) => Math.min(1, Math.max(0, x));
export function studyMap(seed: string, width: number, mode: IceMode) {
  if (mode === 'A') return { ...iceMap(seed, width), count: 0 };
  const glass = mode !== 'B';
  const fractures = new SeededRandom(seed + ':fractures');
  const planes = Array.from({ length: 44 }, (_, i) => {
    const phase = fractures.random() * (2 * Math.PI);
    const y = fractures.range(-1, 1);
    const r = Math.sqrt(1 - y * y);
    return {
      x: r * Math.cos(phase),
      y,
      z: r * Math.sin(phase),
      offset: fractures.range(-0.69, 0.69),
      scale: fractures.range(0.64, 1.3),
      strength: i < 24 ? 1 : 0.56,
    };
  });

  return bakeIce(
    seed,
    width,
    mode === 'E' ? 'none' : 'sharp',
    ({ x, y, z, grain, drift, fine, edge, tilt, plate, noise }, { color, detail, relief }, n) => {
      const k = n * 4;
      const strata = noise(4 * x, 4 * y, 4 * z);
      const tiny = noise(248 * x, 248 * y, 248 * z);
      let cut = 0,
        haze = 0,
        stepHeight = 0,
        depth = 0;
      if (glass) {
        for (const plane of planes) {
          const d = plane.x * x + plane.y * y + plane.z * z - plane.offset;
          if (Math.abs(d) > 0.09) continue;
          const weight =
            clamp(
              0.14 + 1.65 * noise(5 * x + plane.x * 26, 5 * y + plane.y * 26, 5 * z + plane.z * 26)
            ) * plane.strength;
          if (weight === 0) continue;
          const distance = Math.abs(d + 0.0013 * grain + 0.00035 * tiny) / plane.scale;
          const line = Math.exp(-distance * 350) * weight;
          cut = Math.max(cut, line);
          haze = Math.max(haze, Math.exp(-distance * (d > 0 ? 34 : 152)) * weight);
          depth += Math.sign(d) * weight * Math.max(0, 1 - distance / 0.075) ** 2;
          stepHeight += Math.sign(d) * 0.00165 * weight * Math.exp(-distance * 47);
        }
      }
      // The same regional mask drives the plate relief, white edges and emission.
      const blocks = mode === 'D' ? clamp(0.62 - 1.6 * strata) : glass ? 0 : 1;
      const border = Math.exp(-edge * (glass ? 175 : 240));
      const lip = Math.exp(-(((edge - 0.008) / 0.0055) ** 2));
      const frost = clamp(
        0.23 * plate.frost + 0.21 + 0.29 * drift + 0.14 * fine + 0.16 * strata + 0.1 * grain
      );
      const speck = clamp((tiny + 0.43 * grain + 0.3 * fine - 0.37) * 1.8);
      const white = glass
        ? clamp(
            (0.26 + 0.17 * blocks) * border +
              0.38 * blocks * lip +
              0.8 * cut +
              haze * (0.8 + 0.41 * grain) +
              0.28 * speck * (0.4 + frost) +
              0.26 * frost +
              0.08 * drift
          )
        : clamp(0.55 * lip + 0.25 * border + 0.22 * frost + 0.12 * speck);
      const base = tilt + (plate.tone - 0.5) * 0.003;
      relief[n] =
        (0.055 + 0.795 * blocks) * base +
        (0.0002 + 0.00055 * blocks) * lip -
        (0.0005 + 0.0013 * blocks) * border +
        stepHeight +
        0.00021 * drift +
        frost * (0.00018 * fine + 0.0001 * grain);
      const tint =
        0.45 +
        0.27 * plate.tone +
        0.13 * strata +
        0.084 * drift +
        0.04 * fine +
        0.022 * grain +
        (glass ? 0.17 * depth + 0.08 : 0);
      const blue = glass ? 0.58 + 0.3 * strata + 0.17 * drift : 0.13;
      const baseR = (200 - 145 * blue) * tint;
      const baseG = (222 - 57 * blue) * tint;
      const baseB = 255 * tint;
      const occ = 1 - (glass ? 0.06 : 0.32) * border;
      color[k] = (baseR + (255 - baseR) * white) * occ;
      color[k + 1] = (baseG + (255 - baseG) * white) * occ;
      color[k + 2] = (baseB + (255 - baseB) * white) * occ;
      color[k + 3] =
        255 *
        (glass
          ? 0.39 * cut + 0.15 * haze + (0.13 + 0.74 * blocks) * border
          : border + 0.07 * Math.exp(-edge * 32)) *
        clamp(0.17 + noise(3 * x, 3 * y, 3 * z));
      detail[k + 3] = 255 * clamp(0.055 + 0.52 * frost + 0.32 * white);
    }
  );
}
