import { describe, expect, it } from "vitest";
import { D_FAR, D_FOCUS, D_NEAR, depthLook, depths } from "../depth";

describe("depth of field for hero pieces", () => {
  it("draws a nearer piece bigger and on top", () => {
    const near = depthLook(1.5), far = depthLook(3);
    expect(near.scale).toBeGreaterThan(far.scale);
    expect(near.z).toBeGreaterThan(far.z);
    expect(near.scale / far.scale).toBeCloseTo(2, 1);
  });

  it("is sharp on the focal plane and blurs more in front of it than behind", () => {
    expect(depthLook(D_FOCUS).blur).toBe(0);
    const front = depthLook(D_NEAR).blur, back = depthLook(D_FAR).blur;
    expect(front).toBeGreaterThan(back * 2);
    expect(front).toBeGreaterThan(4);
    expect(front).toBeLessThan(8);
    expect(back).toBeGreaterThan(0.5);
    expect(back).toBeLessThan(2.5);
  });

  it("gets blurrier the further a piece sits from the focal plane on either side", () => {
    expect(depthLook(1.4).blur).toBeGreaterThan(depthLook(1.8).blur);
    expect(depthLook(3.1).blur).toBeGreaterThan(depthLook(2.7).blur);
  });

  it("draws distances uniformly in range and the same for the same seed", () => {
    const a = depths(400, 3);
    expect(a).toEqual(depths(400, 3));
    expect(a).not.toEqual(depths(400, 4));
    for (const p of a) { expect(p.d).toBeGreaterThanOrEqual(D_NEAR); expect(p.d).toBeLessThan(D_FAR); expect(p.z).toBeGreaterThanOrEqual(1); expect(p.z).toBeLessThanOrEqual(100); }
    const mid = (D_NEAR + D_FAR) / 2;
    const below = a.filter((p) => p.d < mid).length;
    expect(below).toBeGreaterThan(160);
    expect(below).toBeLessThan(240);
  });
});
