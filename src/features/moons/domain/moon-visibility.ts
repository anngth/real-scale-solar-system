/**
 * At high speeds a moon covers a large part of its orbit between frames and appears
 * to jump around its planet. It is hidden when one frame advances simulated time by
 * more than this fraction of its period...
 */
export const HIDE_STEP_FRACTION = 1 / 8;
/** ...and shown again only below this smaller fraction, so it does not flicker. */
export const SHOW_STEP_FRACTION = 1 / 12;

/**
 * Whether a moon should be drawn, given how far simulated time moved in the last frame.
 * Uses the size of the step, so running backwards and Date Mode jumps count too.
 */
export function isMoonVisible(stepMs: number, periodDays: number, wasVisible: boolean): boolean {
  const fraction = Math.abs(stepMs) / (periodDays * 86_400_000);
  return wasVisible ? fraction <= HIDE_STEP_FRACTION : fraction < SHOW_STEP_FRACTION;
}
