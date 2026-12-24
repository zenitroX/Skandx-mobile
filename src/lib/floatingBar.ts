/**
 * The floating navy pill shared by the tab bar and the property page's action bar.
 * Both read these numbers, so opening a property swaps one pill for the other in place.
 */
export const FLOATING_BAR_HEIGHT = 56;
export const FLOATING_BAR_RADIUS = FLOATING_BAR_HEIGHT / 2;
/** Gap between the pill's edge and the button or tab inside it. */
export const FLOATING_BAR_INSET = 3;
const MAX_WIDTH = 320;

/** Where the pill sits: centred, at most MAX_WIDTH wide, just above the system navigation area. */
export function floatingBarFrame(windowWidth: number, bottomInset: number) {
  const side = Math.max(32, (windowWidth - MAX_WIDTH) / 2);
  return { left: side, right: side, bottom: Math.max(bottomInset, 12) + 4 };
}
