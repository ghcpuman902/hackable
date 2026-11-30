import { describe, expect, it } from "vitest";
import { D_FOCUS, LAYERS, depthLook, layeredDepths, type Layer } from "../depth";

const many = (layer: Layer) => layeredDepths(Array<Layer>(300).fill(layer), 3);

describe("depth of field for hero pieces", () => {
  it("draws a nearer piece bigger and on top", () => {
    const near = depthLook(1.5), far = depthLook(3);
    expect(near.scale).toBeGreaterThan(far.scale);
    expect(near.z).toBeGreaterThan(far.z);
    expect(near.scale / far.scale).toBeCloseTo(2, 1);
  });

  it("is sharp on the focal plane and blurs more in front of it than behind", () => {
    expect(depthLook(D_FOCUS).blur).toBe(0);
    expect(depthLook(1.4).blur).toBeGreaterThan(depthLook(1.8).blur);
    expect(depthLook(3.1).blur).toBeGreaterThan(depthLook(2.7).blur);
  });

  it("keeps the focus layer sharp", () => {
    for (const p of many("focus")) { expect(p.blur).toBeLessThanOrEqual(0.5); expect(p.scale).toBeGreaterThan(0.7); expect(p.scale).toBeLessThan(0.85); }
  });

  it("makes the back layer small and only slightly soft", () => {
    for (const p of many("back")) { expect(p.blur).toBeGreaterThan(0.8); expect(p.blur).toBeLessThan(2); expect(p.scale).toBeLessThan(0.7); }
  });

  it("makes the front layer big, very blurred and on top of everything", () => {
    const front = many("front"), rest = [...many("focus"), ...many("back")];
    for (const p of front) { expect(p.blur).toBeGreaterThan(5); expect(p.blur).toBeLessThan(9); expect(p.scale).toBeGreaterThan(1.3); }
    expect(Math.min(...front.map((p) => p.z))).toBeGreaterThan(Math.max(...rest.map((p) => p.z)));
  });

  it("draws each distance inside its layer, the same for the same seed", () => {
    const layers: Layer[] = ["focus", "back", "front", "focus", "focus", "back"];
    const a = layeredDepths(layers, 9);
    expect(a).toEqual(layeredDepths(layers, 9));
    expect(a).not.toEqual(layeredDepths(layers, 10));
    a.forEach((p, i) => { expect(p.layer).toBe(layers[i]); expect(p.d).toBeGreaterThanOrEqual(LAYERS[p.layer][0]); expect(p.d).toBeLessThan(LAYERS[p.layer][1]); });
  });
});
