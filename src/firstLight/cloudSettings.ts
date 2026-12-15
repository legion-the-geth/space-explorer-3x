import { Color } from 'three/webgpu';

// Opacity and coverage in percent. Heights in thousandths of the visual radius.
export type CloudLayer = { opacity: number; coverage: number; base: number; top: number };
export type CloudDeck = 'banks' | 'veil';
export type CloudProfile = Record<CloudDeck, CloudLayer> & {
  palette: { warm: Color; cool: Color; veil: Color };
};
export const referenceClouds: CloudProfile = {
  banks: { opacity: 75, coverage: 37, base: 6, top: 14 },
  veil: { opacity: 68, coverage: 13, base: 17, top: 25 },
  // Keep the original linear RGB values, even when the picker rounds to 8-bit sRGB.
  palette: {
    warm: new Color(0.94, 0.65, 0.41),
    cool: new Color(0.075, 0.41, 0.55),
    veil: new Color(1, 0.89, 0.73),
  },
};

// Matthieu's favourite of the three profiles tried on FL-01 d on 14 December 2026.
export const secondProfile: CloudProfile = {
  ...referenceClouds,
  banks: { opacity: 95, coverage: 30, base: 5, top: 30 },
  veil: { opacity: 50, coverage: 20, base: 35, top: 60 },
};

// Lower the two decks without changing the coverage or colours of profile 2.
export const cottonClouds: CloudProfile = {
  ...secondProfile,
  banks: { ...secondProfile.banks, base: 3, top: 10 },
  veil: { ...secondProfile.veil, base: 15, top: 20 },
};

export function higherClouds(profile: CloudProfile): CloudProfile {
  const raise = (id: CloudDeck) => ({
    ...profile[id],
    base: referenceClouds[id].base * 2,
    top: referenceClouds[id].top * 2,
  });
  return { ...profile, banks: raise('banks'), veil: raise('veil') };
}

// Preserve the two ordered shells, with at least one step between their edges.
export function altitudeLimits(profile: CloudProfile, id: CloudDeck) {
  return {
    minBase: id === 'banks' ? 0 : profile.banks.top + 1,
    maxBase: profile[id].top - 1,
    minTop: profile[id].base + 1,
    maxTop: id === 'banks' ? profile.veil.base - 1 : 80,
  };
}
