import { iceMap } from '../ice';
import { iceVariantMap } from '../iceVariants';

const variants = { B: 'polished', C: 'fractured', D: 'mixed', E: 'slabs' } as const;
export type IceMode = 'A' | keyof typeof variants;

export function studyMap(seed: string, width: number, mode: IceMode) {
  if (mode === 'A') return { ...iceMap(seed, width), count: 0 };
  return iceVariantMap(seed, width, variants[mode]);
}
