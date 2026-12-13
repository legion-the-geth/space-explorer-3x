import { expect, it } from 'vitest';
import { UniverseGenerator } from './UniverseGenerator';

it('reproduces the same stars after visiting another region', () => {
  const universe = new UniverseGenerator('prototype-regression');
  const region = universe.generateSystemsInRegion(-200, 200, -200, 200);
  expect(region.length).toBeGreaterThan(0);
  universe.generateSystemsInRegion(500, 700, 500, 700);
  expect(universe.generateSystemsInRegion(-200, 200, -200, 200)).toStrictEqual(region);
});
