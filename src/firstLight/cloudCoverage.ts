// The original masks clip to [0, 1]. Keep their overflow in two extra channels
// so expanding a bank can reveal structure even inside the original clear sky.
export const overflowScale = 64;
const resolution = 256;
const firstBin = -2 * resolution;

export function densityHistogram() {
  const bins = new Float64Array(5 * resolution + 1);
  let total = 0;
  return {
    record(density: number, area: number) {
      const index = Math.min(
        bins.length - 1,
        Math.max(0, Math.round(density * resolution) - firstBin)
      );
      bins[index] = (bins[index] ?? 0) + area;
      total += area;
      return 128 + (density - Math.max(0, Math.min(1, density))) * overflowScale;
    },
    // Invert the area distribution once in the worker. A dense texel has a
    // shifted mask >= 0.5. The endpoints force a clear or fully covered sky.
    shifts() {
      const shifts = new Float32Array(101);
      let bin = bins.length;
      let area = 0;
      for (let percent = 1; percent < 100; percent++) {
        while (bin > 0 && area < (total * percent) / 100) area += bins[--bin] ?? 0;
        shifts[percent] = 0.5 - (bin + firstBin) / resolution;
      }
      shifts[0] = -3;
      shifts[100] = 3;
      return shifts;
    },
  };
}
