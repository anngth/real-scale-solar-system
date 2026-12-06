/**
 * Date range and body lookup shared by the simulation. Positions themselves come from
 * Astronomy Engine via features/planet-rendering/domain/heliocentric-scene.
 */

import * as AE from "astronomy-engine";

// Accurate date range for Astronomy Engine calculations
const MIN_ACCURATE_YEAR = 1700;
const MAX_ACCURATE_YEAR = 2300;
export const MIN_SIMULATION_DATE = new Date(MIN_ACCURATE_YEAR, 0, 1, 12);
export const MAX_SIMULATION_DATE = new Date(MAX_ACCURATE_YEAR, 11, 31, 12);

function isValidDate(date: Date): boolean {
  return date instanceof Date && !isNaN(date.getTime());
}

/** Planet names to Astronomy Engine bodies. */
export const PLANET_BODY_MAP: Record<string, AE.Body> = {
  Mercury: AE.Body.Mercury,
  Venus: AE.Body.Venus,
  Earth: AE.Body.Earth,
  Mars: AE.Body.Mars,
  Jupiter: AE.Body.Jupiter,
  Saturn: AE.Body.Saturn,
  Uranus: AE.Body.Uranus,
  Neptune: AE.Body.Neptune,
};

/** True if the date's year is within the accurate range (1700-2300). */
export function isDateInAccurateRange(date: Date): boolean {
  if (!isValidDate(date)) return false;
  const year = date.getFullYear();
  return year >= MIN_ACCURATE_YEAR && year <= MAX_ACCURATE_YEAR;
}

/** Checks a date for the simulation, with a message when it is unusable. */
export function validateDate(date: Date): { valid: boolean; error?: string } {
  if (!isValidDate(date)) {
    return { valid: false, error: "Invalid date format" };
  }
  const year = date.getFullYear();
  if (year < MIN_ACCURATE_YEAR) {
    return { valid: false, error: `Date must be after ${MIN_ACCURATE_YEAR}` };
  }
  if (year > MAX_ACCURATE_YEAR) {
    return { valid: false, error: `Date must be before ${MAX_ACCURATE_YEAR}` };
  }
  return { valid: true };
}
