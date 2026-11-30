/* Depth of field for the floating hero pieces, from thin-lens optics, in three layers.
   One uniform draw put too many pieces out of focus at once, so each piece is given a layer and its distance d is
   drawn uniformly inside that layer's band from a seeded generator (the server and the browser agree):
   - focus: most pieces, every card with text, jittered tightly around D_FOCUS so they stay sharp (blur under 0.4px);
   - back: a few small pieces behind the focal plane, slightly soft (about 1px to 1.8px);
   - front: one or two big pieces near the edges, very blurred (about 5.5px to 8.4px).
   Within a layer everything still follows from d:
   - scale: apparent size goes as 1/d, normalised so a piece on the focal plane draws at S_FOCUS;
   - blur: the circle of confusion of a thin lens focused at D_FOCUS is proportional to |1/d - 1/D_FOCUS|;
   - z: closer pieces paint on top. */
export type Layer = "front" | "focus" | "back";

export const D_FOCUS = 2.4;
export const LAYERS: Record<Layer, readonly [number, number]> = {
  front: [1.1, 1.35],
  focus: [2.28, 2.54],
  back: [2.8, 3.2],
};
export const D_NEAR = LAYERS.front[0];
export const D_FAR = LAYERS.back[1];
export const S_FOCUS = 0.78;
/* Blur in px per unit of |1/d - 1/D_FOCUS|. */
export const BLUR_K = 17;

export type Depth = { d: number; layer: Layer; scale: number; blur: number; z: number };

export function depthLook(d: number, layer: Layer = "focus"): Depth {
  const scale = S_FOCUS * (D_FOCUS / d);
  const blur = BLUR_K * Math.abs(1 / d - 1 / D_FOCUS);
  /* 1 to 100, nearest highest; whole numbers so equal depths stay in markup order. */
  const z = 1 + Math.round(((D_FAR - d) / (D_FAR - D_NEAR)) * 99);
  return { d, layer, scale: round(scale, 3), blur: round(blur, 2), z };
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

/* One depth per piece: d uniform inside its layer's band, the same for the same seed. */
export const layeredDepths = (layers: readonly Layer[], seed = 7): Depth[] => {
  const rnd = seeded(seed);
  return layers.map((layer) => {
    const [lo, hi] = LAYERS[layer];
    return depthLook(lo + (hi - lo) * rnd(), layer);
  });
};

const round = (x: number, p: number) => Math.round(x * 10 ** p) / 10 ** p;
