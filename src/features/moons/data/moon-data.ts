/** Planets whose moons are drawn. Astronomy Engine has ephemerides for these moons only. */
export type MoonParent = "Earth" | "Jupiter";

export type MoonData = {
  name: string;
  parent: MoonParent;
  /** Mean diameter. */
  diameterInKm: number;
  /** Sidereal orbital period. */
  periodDays: number;
  /** Plain surface colour; moons are not textured. */
  color: string;
};

/** Mean diameters and sidereal periods from NASA's planetary fact sheets. */
export const MOONS: MoonData[] = [
  { name: "Moon", parent: "Earth", diameterInKm: 3474.8, periodDays: 27.3217, color: "#a9a9a9" },
  { name: "Io", parent: "Jupiter", diameterInKm: 3643.2, periodDays: 1.769138, color: "#d8c46a" },
  { name: "Europa", parent: "Jupiter", diameterInKm: 3121.6, periodDays: 3.551181, color: "#cdbfa6" },
  { name: "Ganymede", parent: "Jupiter", diameterInKm: 5268.2, periodDays: 7.154553, color: "#8f877c" },
  { name: "Callisto", parent: "Jupiter", diameterInKm: 4820.6, periodDays: 16.689018, color: "#62594f" },
];

export function moonsOf(parent: string): MoonData[] {
  return MOONS.filter((moon) => moon.parent === parent);
}
