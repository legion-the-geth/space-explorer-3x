import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { plateGeometry } from '../plates';
import { moonMap } from '../surfaces';
import { studyMap } from './study';

const seed = 'first-light-v1:ice';

it('uses the exact E maps and twice the reference plate area in First Light', () => {
  const moon = moonMap(seed, 64);
  const study = studyMap(seed, 64, 'E');
  expect(moon.color).toEqual(study.color);
  expect(moon.detail).toEqual(study.detail);
  expect(moon.plateCount).toBe(194);
  expect(moon.plateCount).toBe(Math.round(study.count / 2));
});

it('reproduces mixed ice independently of other studies', () => {
  const c = studyMap(seed, 64, 'C');
  const mixed = studyMap(seed, 64, 'D');
  expect(mixed.detail).not.toEqual(c.detail);
  expect(mixed.color).not.toEqual(studyMap(seed, 64, 'B').color);
  expect(studyMap(seed, 64, 'D')).toEqual(mixed);
});

it('keeps the long fractures on E while dropping the underlying plate network', () => {
  const c = studyMap(seed, 128, 'C');
  const e = studyMap(seed, 128, 'E');
  expect(e.count).toBe(c.count);
  expect(e.detail).not.toEqual(c.detail);
  // Emission in E can only come from fractures already present in C.
  const mask = e.color.filter((_, i) => i % 4 === 3);
  const original = c.color.filter((_, i) => i % 4 === 3);
  expect(mask.some((value) => value > 0)).toBe(true);
  expect(mask.some((value, i) => value < (original[i] ?? 0))).toBe(true);
  expect(mask.every((value, i) => value <= (original[i] ?? 0))).toBe(true);
});

it.each([2, 6, 8, 12])(
  'builds tilted planar tops at approximately %d times the mean area',
  (factor) => {
    const reference = studyMap(seed, 32, 'B').count;
    const count = Math.round(reference / factor);
    const geometry = plateGeometry(seed, count);
    const pos = geometry.getAttribute('position');
    const lip = geometry.getAttribute('lip');
    const tops = new Map<string, Vector3>();
    let maxDeviation = 0,
      maxTilt = 0;
    for (let i = 0; i < pos.count; i += 3) {
      // Only the triangles on top have no bevel vertices.
      if (lip.getX(i) + lip.getX(i + 1) + lip.getX(i + 2) > 0) continue;
      const center = new Vector3().fromBufferAttribute(pos, i);
      const a = new Vector3().fromBufferAttribute(pos, i + 1).sub(center);
      const b = new Vector3().fromBufferAttribute(pos, i + 2).sub(center);
      const normal = a.clone().cross(b).normalize();
      const key = center.toArray().join(',');
      const top = tops.get(key);
      if (!top) tops.set(key, normal);
      else maxDeviation = Math.max(maxDeviation, Math.abs(top.dot(a)), Math.abs(top.dot(b)));
      maxTilt = Math.max(maxTilt, center.angleTo(normal));
      expect(normal.dot(center)).toBeGreaterThan(0.9);
    }
    expect(tops.size).toBe(count);
    expect(maxDeviation).toBeLessThan(0.0001);
    expect(maxTilt).toBeGreaterThan(0.02);
    const replay = plateGeometry(seed, count);
    expect(replay.getAttribute('position').array).toEqual(pos.array);
    replay.dispose();
    geometry.dispose();
  }
);
