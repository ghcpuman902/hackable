import { describe, expect, it } from "vitest";
import { leftForClick, leftForOffset, overflows, thumb } from "../rail";

const v = { client: 400, scroll: 1200, left: 0 };

describe("rail", () => {
  it("knows when the row overflows", () => {
    expect(overflows(v)).toBe(true);
    expect(overflows({ client: 400, scroll: 400.5, left: 0 })).toBe(false);
  });
  it("sizes the thumb by the visible share and moves it with the scroll", () => {
    expect(thumb(v, 120)).toEqual({ size: 40, offset: 0 });
    expect(thumb({ ...v, left: 800 }, 120)).toEqual({ size: 40, offset: 80 });
    expect(thumb({ ...v, left: 400 }, 120).offset).toBeCloseTo(40);
  });
  it("keeps a minimum thumb and fills the track when nothing overflows", () => {
    expect(thumb({ client: 100, scroll: 10000, left: 0 }, 120).size).toBe(24);
    expect(thumb({ client: 400, scroll: 400, left: 0 }, 120)).toEqual({ size: 120, offset: 0 });
  });
  it("turns a drag offset back into a scroll position, clamped", () => {
    expect(leftForOffset(v, 120, 40)).toBeCloseTo(400);
    expect(leftForOffset(v, 120, -10)).toBe(0);
    expect(leftForOffset(v, 120, 500)).toBe(800);
    const back = leftForOffset(v, 120, thumb({ ...v, left: 333 }, 120).offset);
    expect(back).toBeCloseTo(333);
  });
  it("centres the thumb on a click", () => {
    expect(leftForClick(v, 120, 60)).toBeCloseTo(400);
    expect(leftForClick(v, 120, 0)).toBe(0);
    expect(leftForClick(v, 120, 120)).toBe(800);
  });
});
