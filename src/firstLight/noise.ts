import type { SeededRandom } from '../game/generation/SeededRandom';

const smooth = (x: number) => x * x * (3 - 2 * x);

// Interpolate lattice values in local XYZ so the field has no polar axis.
export function volumeNoise(random: SeededRandom) {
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
