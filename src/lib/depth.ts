/* Depth of field for the floating hero pieces, from thin-lens optics.
   Each piece sits at a distance d, drawn uniformly between D_NEAR and D_FAR from a seeded generator, so the server
   and the browser agree. Everything else follows from d:
   - scale: apparent size goes as 1/d, normalised so a piece on the focal plane draws at S_FOCUS;
   - blur: the circle of confusion of a thin lens focused at D_FOCUS is proportional to |1/d - 1/D_FOCUS|. The focal
     plane sits in the far middle, so near pieces are big and very blurred and far pieces only slightly soft;
   - z: closer pieces paint on top. */
export const D_NEAR = 1.3;
export const D_FAR = 3.2;
export const D_FOCUS = 2.4;
export const S_FOCUS = 0.78;
/* Blur in px per unit of |1/d - 1/D_FOCUS|: about 6px at D_NEAR and under 2px at D_FAR. */
export const BLUR_K = 17;

export type Depth = { d: number; scale: number; blur: number; z: number };

export function depthLook(d: number): Depth {
  const scale = S_FOCUS * (D_FOCUS / d);
  const blur = BLUR_K * Math.abs(1 / d - 1 / D_FOCUS);
  /* 1 to 100, nearest highest; whole numbers so equal depths stay in markup order. */
  const z = 1 + Math.round(((D_FAR - d) / (D_FAR - D_NEAR)) * 99);
  return { d, scale: round(scale, 3), blur: round(blur, 2), z };
}

/* mulberry32: a tiny seeded generator, uniform on [0, 1). */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* n distances, uniform between D_NEAR and D_FAR, the same for the same seed. */
export const depths = (n: number, seed = 7): Depth[] => {
  const rnd = seeded(seed);
  return Array.from({ length: n }, () => depthLook(D_NEAR + (D_FAR - D_NEAR) * rnd()));
};

const round = (x: number, p: number) => Math.round(x * 10 ** p) / 10 ** p;
