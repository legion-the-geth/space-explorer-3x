import { Vector3 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { firstLight, surfaceInputs } from '../simulation/firstLight';
import { weatherMotion } from './oceanClouds';
import { cycloneAxis, weatherField, weatherMap } from './oceanWeather';

const seed = surfaceInputs(firstLight.bodies, 'ocean').surfaceSeed;

describe('ocean weather', () => {
  it('replays the same weather for one world and changes it for another', () => {
    const weather = weatherMap(seed, 64);
    expect(weather.bytes).toHaveLength(64 * 32 * 4);
    expect(weather).toEqual(weatherMap(seed, 64));
    expect(weather.bytes).not.toEqual(weatherMap('other', 64).bytes);
    expect(() => weatherMap(seed, 63)).toThrow(RangeError);
  });

  it('preserves the density and height fields at the seam and poles', () => {
    const field = weatherField(seed);
    for (const sign of [-1, 1]) {
      for (const key of ['density', 'relief', 'grain', 'tufts'] as const) {
        expect(field(1e-8, sign, 0)[key]).toBeCloseTo(field(0, sign, 1e-8)[key], 4);
        expect(field(-0.8, sign * 0.6, 1e-8)[key]).toBeCloseTo(
          field(-0.8, sign * 0.6, -1e-8)[key],
          4
        );
      }
    }
  });

  it('covers the requested fraction of the sphere with dense cloud columns', () => {
    const width = 512;
    const { bytes, shifts } = weatherMap(seed, width);
    for (const percent of [15, 20, 24, 30, 40]) {
      const shift = shifts[percent] ?? NaN;
      let dense = 0;
      let total = 0;
      for (let j = 0; j < width / 2; j++) {
        const area = Math.sin(((j + 0.5) * 2 * Math.PI) / width);
        for (let i = 0; i < width; i++) {
          const value = bytes[4 * (j * width + i)] ?? NaN;
          if (value / 255 + shift >= 0.5) dense += area;
          total += area;
        }
      }
      expect(Math.abs((100 * dense) / total - percent)).toBeLessThan(1);
    }
  });
});

describe('ocean cyclone motion', () => {
  const eye = new Vector3(...cycloneAxis);
  const east = new Vector3(0, 1, 0).cross(eye).normalize();

  it('keeps the eye on the drifting sky through a longitude wrap', () => {
    const motion = weatherMotion();
    for (let i = 1; i <= 5; i++) {
      motion.advance(300, 1, 105);
      const current = eye.clone().applyAxisAngle(new Vector3(0, 1, 0), (i * Math.PI) / 2);
      current.applyMatrix3(motion.sky).applyMatrix3(motion.cyclone);
      expect(current.distanceTo(eye)).toBeLessThan(1e-12);
    }
  });

  it('pauses and retimes the spin without moving the surrounding sky or losing phase', () => {
    const motion = weatherMotion();
    const arm = () => east.clone().applyMatrix3(motion.cyclone);
    motion.advance(105 / 4, 0, 105);
    const quarter = arm();
    expect(quarter.dot(east)).toBeCloseTo(0);
    motion.advance(60, 0, 0);
    expect(arm()).toEqual(quarter);
    motion.advance(90, 0, 120);
    expect(arm().distanceTo(east)).toBeLessThan(1e-12);
    expect(motion.sky.equals(weatherMotion().sky)).toBe(true);
  });

  it('turns the wall in 120 seconds while the outer arms take 300 seconds', () => {
    const motion = weatherMotion();
    motion.setAcceleration(2.5);
    for (let i = 1; i <= 20; i++) {
      motion.advance(30, 2, 300);
      const outer = east.clone().applyMatrix3(motion.cyclone);
      const wall = outer.clone().applyAxisAngle(eye, motion.flow.x);
      expect(outer.distanceTo(east.clone().applyAxisAngle(eye, (i * Math.PI) / 5))).toBeLessThan(
        1e-12
      );
      expect(wall.distanceTo(east.clone().applyAxisAngle(eye, (i * Math.PI) / 2))).toBeLessThan(
        1e-12
      );
    }
  });

  it('holds the differential phase while stopped or comparing with rigid rotation', () => {
    const motion = weatherMotion();
    motion.setAcceleration(4);
    motion.advance(13, 1, 120);
    const before = motion.flow.clone();
    motion.advance(90, 4, 0);
    expect(motion.flow).toEqual(before);
    motion.setAcceleration(1);
    expect(motion.flow.length()).toBe(0);
    motion.setAcceleration(4);
    expect(motion.flow).toEqual(before);
  });

  it('bounds advection and hands off between samples without a jump at each wrap', () => {
    const motion = weatherMotion();
    motion.setAcceleration(4);
    // At 120 s and ×4 the wall gains a full turn every 40 s.
    const step = 40 / 24;
    const epsilon = 1e-6;
    motion.advance(step - epsilon, 0, 120);
    expect(motion.flow.w).toBeCloseTo(1, 8);
    expect(motion.flow.z).toBeCloseTo(0, 5);
    motion.advance(2 * epsilon, 0, 120);
    expect(motion.flow.w).toBeCloseTo(0, 8);
    expect(motion.flow.y).toBeCloseTo(0, 5);
    for (let i = 0; i < 100; i++) {
      motion.advance(600.25, 4, 120);
      expect(Math.abs(motion.flow.y)).toBeLessThanOrEqual(Math.PI / 12);
      expect(Math.abs(motion.flow.z)).toBeLessThanOrEqual(Math.PI / 12);
    }
  });

  it('resets all phases before the next frame', () => {
    const motion = weatherMotion();
    motion.setAcceleration(2.5);
    motion.advance(71, 2, 90);
    motion.reset();
    const fresh = weatherMotion();
    fresh.setAcceleration(2.5);
    for (const state of [motion, fresh]) state.advance(15, 1, 105);
    expect(motion.sky).toEqual(fresh.sky);
    expect(motion.cyclone).toEqual(fresh.cyclone);
    expect(motion.flow).toEqual(fresh.flow);
  });
});
