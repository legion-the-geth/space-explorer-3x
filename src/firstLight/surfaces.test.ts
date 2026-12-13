import { expect, it } from 'vitest';
import { cloudMap, iceMap } from './surfaces';

it.each([cloudMap, iceMap])(
  'reproduces %s independently of other texture generations',
  (generate) => {
    const pixels = generate('first-light-v1:test', 64);
    expect(pixels.length).toBe(64 * 32 * 4);
    expect(generate('other', 64)).not.toEqual(pixels);
    expect(generate('first-light-v1:test', 64)).toEqual(pixels);
  }
);
