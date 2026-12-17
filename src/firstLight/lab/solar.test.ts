import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { granulation } from './solarField';
import { strands } from './solarPlasma';
import { sheetGeometry, sheetRegions, stage } from './solarSheets';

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

it.each(['arches', 'jets', 'threads'] as const)('anchors %s below the surface', (kind) => {
  const geometry = strands(seed, kind);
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

it('keeps the warmth per strand, with golden inner loops and red outer ones', () => {
  const geometry = strands(seed, 'threads');
  const uv = geometry.getAttribute('uv');
  const heat = geometry.getAttribute('warmth');
  const colors: number[] = [];
  let constant = true;
  for (let i = 0; i < heat.count; i++) {
    if (uv.getX(i) === 0 && uv.getY(i) < 0) colors.push(heat.getX(i));
    if (heat.getX(i) !== colors.at(-1)) constant = false;
  }
  expect(constant).toBe(true);
  // First arcade has eight bundles of four strands, from low to high.
  expect(Math.min(...colors.slice(0, 4))).toBeGreaterThan(0.7);
  expect(Math.max(...colors.slice(28, 32))).toBeLessThan(0.3);
  geometry.dispose();
});

it('reproduces the same threads and keeps jets below the main arcade throughout a pulse', () => {
  const threads = strands(seed, 'threads');
  const replay = strands(seed, 'threads');
  const jets = strands(seed, 'jets');
  expect(replay.getAttribute('position').array).toEqual(threads.getAttribute('position').array);
  const height = (geometry: typeof threads) => {
    const positions = geometry.getAttribute('position');
    const point = new Vector3();
    let maximum = 0;
    for (let i = 0; i < positions.count; i += 2)
      maximum = Math.max(maximum, point.fromBufferAttribute(positions, i).length() - 1);
    return maximum;
  };
  expect(height(jets) * 1.09).toBeLessThan(height(threads) * 0.976);
  for (const geometry of [threads, replay, jets]) geometry.dispose();
});

it.each([false, true])(
  'keeps neighbouring sheets on a staggered, reproducible cycle (spray %s)',
  (fountain) => {
    const regions = sheetRegions(seed, fountain);
    expect(sheetRegions(seed, fountain)).toEqual(regions);
    expect(sheetRegions('other', fountain)).not.toEqual(regions);
    expect(new Set(regions.map((region) => region.period)).size).toBe(regions.length);
    for (const { radial, along, period, layers } of regions) {
      expect(radial.length()).toBeCloseTo(1);
      expect(radial.dot(along)).toBeCloseTo(0);
      expect(period).toBeGreaterThanOrEqual(fountain ? 1.5 : 6.4);
      expect(period).toBeLessThan(fountain ? 3.3 : 10.8);
      expect([2, 3]).toContain(layers.length);
      expect(layers[0]?.level).toBe(0);
      expect(layers.at(-1)?.level).toBe(1);
      const onsets = layers.map((layer) => layer.onset);
      const ends = layers.map((layer) => layer.end);
      expect(new Set(onsets).size).toBe(layers.length);
      expect(Math.min(...onsets)).toBe(0);
      expect(Math.max(...onsets)).toBeLessThan(stage);
      expect(Math.min(...ends)).toBeGreaterThan(2 * stage);
      expect(Math.max(...ends)).toBeCloseTo(3 * stage);
    }
  }
);

it.each([false, true])(
  'keeps separate plasma sheets disconnected across their full width (spray %s)',
  (fountain) => {
    const geometry = sheetGeometry(seed, fountain);
    const coords = geometry.getAttribute('uv');
    const shapes = geometry.getAttribute('sheetShape');
    const index = geometry.getIndex();
    if (!index) throw new Error('Missing sheet indices');
    const layers = sheetRegions(seed, fountain).flatMap((region) => region.layers);
    let starts = 0,
      ends = 0;
    for (let i = 0; i < coords.count; i++) {
      if (coords.getX(i) === 0 && coords.getY(i) === -1) starts++;
      if (coords.getX(i) === 1 && coords.getY(i) === 1) ends++;
    }
    expect([starts, ends]).toEqual([layers.length, layers.length]);
    let bridges = 0;
    for (let i = 0; i < index.count; i += 3) {
      const a = shapes.getW(index.getX(i));
      if (a !== shapes.getW(index.getX(i + 1)) || a !== shapes.getW(index.getX(i + 2))) bridges++;
    }
    expect(bridges).toBe(0);
    geometry.dispose();
  }
);

it('balances the reference arch at 15% with a short quiet interval', () => {
  const [main] = sheetRegions(seed, false);
  if (!main) throw new Error('Missing reference arch');
  const duration = main.period / 0.15;
  expect(duration * stage).toBeCloseTo(20.19, 1);
  expect(duration * (1 - 3 * stage)).toBeCloseTo(6.73, 1);
});
