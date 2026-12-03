/**
 * Simulation speed slider scale.
 *
 * Speeds span 1× to 10,000,000×, but motion is only easy to tell apart up to about
 * 100,000×; above that every speed looks like a blur. A linear slider gave that useful
 * range 1% of the track. This scale is logarithmic and gives 1–100,000× 60% of the
 * track (about 2% speed change per step) and 100,000–10,000,000× the other 40%.
 */

export const MIN_SPEED = 1;
export const MAX_SPEED = 10_000_000;
/** Upper end of the range where speed differences are visible. */
export const FINE_SPEED_MAX = 100_000;
/** Share of the slider track given to MIN_SPEED–FINE_SPEED_MAX. */
export const FINE_TRACK_SHARE = 0.6;
/** Slider positions run 0..SPEED_SLIDER_STEPS. */
export const SPEED_SLIDER_STEPS = 1000;

const FINE_DECADES = Math.log10(FINE_SPEED_MAX / MIN_SPEED);
const COARSE_DECADES = Math.log10(MAX_SPEED / FINE_SPEED_MAX);

export function clampSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return MIN_SPEED;
  return Math.min(Math.max(speed, MIN_SPEED), MAX_SPEED);
}

/** Whole numbers below 100, three significant figures above (e.g. 47,300). */
export function roundSpeed(speed: number): number {
  const clamped = clampSpeed(speed);
  if (clamped < 100) return Math.round(clamped);
  const unit = 10 ** (Math.floor(Math.log10(clamped)) - 2);
  return clampSpeed(Math.round(clamped / unit) * unit);
}

/** Slider position (0..SPEED_SLIDER_STEPS) → speed, rounded to a readable value. */
export function sliderToSpeed(position: number): number {
  const fraction = Math.min(Math.max(position / SPEED_SLIDER_STEPS, 0), 1);
  const decades = fraction <= FINE_TRACK_SHARE
    ? (fraction / FINE_TRACK_SHARE) * FINE_DECADES
    : FINE_DECADES + ((fraction - FINE_TRACK_SHARE) / (1 - FINE_TRACK_SHARE)) * COARSE_DECADES;
  return roundSpeed(MIN_SPEED * 10 ** decades);
}

/** Speed → nearest slider position (0..SPEED_SLIDER_STEPS). */
export function speedToSlider(speed: number): number {
  const decades = Math.log10(clampSpeed(speed) / MIN_SPEED);
  const fraction = decades <= FINE_DECADES
    ? (decades / FINE_DECADES) * FINE_TRACK_SHARE
    : FINE_TRACK_SHARE + ((decades - FINE_DECADES) / COARSE_DECADES) * (1 - FINE_TRACK_SHARE);
  return Math.round(fraction * SPEED_SLIDER_STEPS);
}

/** Labelled marks under the slider. */
export const SPEED_TICKS: { speed: number; label: string }[] = [
  { speed: 1, label: "1" },
  { speed: 100, label: "100" },
  { speed: 1_000, label: "1K" },
  { speed: 10_000, label: "10K" },
  { speed: 100_000, label: "100K" },
  { speed: 10_000_000, label: "10M" },
];
