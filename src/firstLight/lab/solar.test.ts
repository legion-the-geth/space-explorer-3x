import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { granulation } from './solarField';
import { strands } from './solarPlasma';

const seed = 'first-light-v1:star';

it('reconstructs both convection and detail channels independently of visits', () => {
  const first = granulation(seed, 16);
  expect(first).toHaveLength(16 ** 3 * 4);
  expect(granulation('other', 16)).not.toEqual(first);
  expect(granulation(seed, 16)).toEqual(first);
  for (let c = 0; c < 4; c++) {
    const values = first.filter((_, i) => i % 4 === c);
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(100);
  }
});

it.each([true, false])('anchors the plasma paths below the surface (fountain %s)', (fountain) => {
  const geometry = strands(seed, fountain);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const point = new Vector3();
  let roots = 0,
    crowns = 0;
  for (let i = 0; i < position.count; i += 2) {
    const t = uv.getX(i);
    const radius = point.fromBufferAttribute(position, i).length();
    if (t === 0 || t === 1) {
      expect(radius).toBeLessThan(1);
      roots++;
    }
    if (t === 0.5) {
      expect(radius).toBeGreaterThan(1);
      crowns++;
    }
  }
  expect(crowns).toBeGreaterThan(50);
  expect(roots).toBe(crowns * 2);
  expect(geometry.index?.count).toBe(3 * (position.count - roots));
  geometry.dispose();
});
