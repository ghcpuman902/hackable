/* The geometry of a custom horizontal scrollbar: a track of fixed width with a thumb whose size is the visible share of
   the content and whose offset follows the scroll position. Pure, so the component only reads and writes pixels. */
export type RailView = { client: number; scroll: number; left: number };

/* The row overflows when its content is wider than its box (a pixel of rounding is not overflow). */
export const overflows = (v: RailView) => v.scroll - v.client > 1;

/* Thumb size and offset in track pixels. The thumb is never narrower than min, so it stays easy to grab. */
export function thumb(v: RailView, track: number, min = 24): { size: number; offset: number } {
  if (!overflows(v) || track <= 0) return { size: track, offset: 0 };
  const size = Math.min(track, Math.max(min, (v.client / v.scroll) * track));
  const max = v.scroll - v.client;
  const p = Math.min(1, Math.max(0, v.left / max));
  return { size, offset: p * (track - size) };
}

/* The scroll position for a thumb offset (dragging): the inverse of thumb(). */
export function leftForOffset(v: RailView, track: number, offset: number, min = 24): number {
  const { size } = thumb(v, track, min);
  const room = track - size;
  if (room <= 0) return 0;
  return (Math.min(room, Math.max(0, offset)) / room) * (v.scroll - v.client);
}

/* The scroll position for a click at x on the track: the thumb's centre moves to the click. */
export const leftForClick = (v: RailView, track: number, x: number, min = 24) =>
  leftForOffset(v, track, x - thumb(v, track, min).size / 2, min);
