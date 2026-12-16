import { SeededRandom } from '../../game/generation/SeededRandom';

// Tile a volume instead of a latitude map so granules keep their proportions at the poles.
// R measures distance to a lane, G to the cell centre. BA drive independent flow fields.
export const cellCount = 16;
export const volumeSize = cellCount * 8;

export function granulation(seed: string, size = volumeSize) {
  const random = new SeededRandom(seed + ':granulation');
  const offsets = Float32Array.from({ length: cellCount ** 3 * 3 }, () => random.range(0.08, 0.92));
  const bytes = new Uint8Array(size ** 3 * 4);
  const step = cellCount / size;
  const mask = cellCount - 1;
  let index = 0;
  for (let k = 0; k < size; k++) {
    const z = (k + 0.5) * step;
    for (let j = 0; j < size; j++) {
      const y = (j + 0.5) * step;
      for (let i = 0; i < size; i++) {
        const x = (i + 0.5) * step;
        let first = Infinity;
        let second = Infinity;
        for (let c = Math.floor(z) - 1; c <= Math.floor(z) + 1; c++) {
          for (let b = Math.floor(y) - 1; b <= Math.floor(y) + 1; b++) {
            const row = ((c & mask) * cellCount + (b & mask)) * cellCount;
            for (let a = Math.floor(x) - 1; a <= Math.floor(x) + 1; a++) {
              const id = 3 * (row + (a & mask));
              const dx = a - x + (offsets[id] ?? 0);
              const dy = b - y + (offsets[id + 1] ?? 0);
              const dz = c - z + (offsets[id + 2] ?? 0);
              const distance = dx * dx + dy * dy + dz * dz;
              if (distance < first) {
                second = first;
                first = distance;
              } else if (distance < second) second = distance;
            }
          }
        }
        bytes[index++] = Math.min(255, 480 * (Math.sqrt(second) - Math.sqrt(first)));
        bytes[index++] = Math.min(255, 265 * Math.sqrt(first));
        bytes[index++] = random.random() * 256;
        bytes[index++] = random.random() * 256;
      }
    }
  }
  return bytes;
}
