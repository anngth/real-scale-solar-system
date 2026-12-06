import { MAX_SIMULATION_DATE, MIN_SIMULATION_DATE } from "@/utils/astronomy-calculations";

/** Edge of the accurate date range that the clock has run into. */
export type SimulationLimit = "start" | "end";

/**
 * Simulated seconds per real second, with direction: negative runs time backwards,
 * zero is paused.
 */
export function getTimeRate(speed: number, isPaused: boolean, isReversed: boolean): number {
  if (isPaused) return 0;
  return isReversed ? -speed : speed;
}

/** Moves the clock by `deltaSeconds` of real time, staying inside the accurate date range. */
export function advanceSimulationTime(timestamp: number, deltaSeconds: number, rate: number): number {
  const next = timestamp + deltaSeconds * rate * 1000;
  return Math.min(Math.max(next, MIN_SIMULATION_DATE.getTime()), MAX_SIMULATION_DATE.getTime());
}

/**
 * The limit the clock is stuck at, if it is at one and time runs toward it. At the
 * end of the range running backwards (or paused) is not stuck, so this returns null.
 */
export function getSimulationLimit(timestamp: number, isReversed: boolean): SimulationLimit | null {
  if (!isReversed && timestamp >= MAX_SIMULATION_DATE.getTime()) return "end";
  if (isReversed && timestamp <= MIN_SIMULATION_DATE.getTime()) return "start";
  return null;
}
