/** Lengths of the bones, tower units. Proportions of an adult: legs make half of the height. */
export const BONES = { thigh: 0.39, shin: 0.39, torso: 0.46, arm: 0.28, forearm: 0.27, neck: 0.05 } as const;
export type Limb = 'thigh' | 'shin' | 'arm' | 'forearm';
export const OUTLINE = '#150a2c';
