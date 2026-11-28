/**
 * Physics and astronomy constants used throughout the application
 */

/**
 * Number of seconds in one day (24 hours * 60 minutes * 60 seconds)
 */
export const SECONDS_PER_DAY = 86400;
export const MILLISECONDS_PER_DAY = SECONDS_PER_DAY * 1000;

// IAU 2012 Resolution B2. The scene uses the same scale for distances and radii.
export const AU_IN_KM = 149_597_870.7;
export const AU_TO_SCENE_UNITS = 1000;

export function kmToSceneUnits(kilometers: number): number {
  return (kilometers / AU_IN_KM) * AU_TO_SCENE_UNITS;
}

/**
 * Full circle in radians (2π)
 */
export const FULL_CIRCLE_RADIANS = 2 * Math.PI;

/**
 * Earth's orbital period in days (sidereal year)
 * Used as fallback when planet data is missing
 */
export const EARTH_ORBITAL_PERIOD_DAYS = 365.256;

// Lamy et al. (2025), https://doi.org/10.1038/s41550-025-02492-z
export const URANUS_ROTATION_PERIOD_DAYS = -17.247864 / 24;

/**
 * JPL sidereal orbital periods, converted from Julian years to days.
 * Source: https://ssd.jpl.nasa.gov/planets/phys_par.html
 */
export const NASA_JPL_ORBITAL_PERIODS = {
  Mercury: 87.969,
  Venus: 224.701,
  Earth: EARTH_ORBITAL_PERIOD_DAYS,
  Mars: 686.98,
  Jupiter: 4332.82,
  Saturn: 10755.699,
  Uranus: 30687.153,
  Neptune: 60190.03,
} as const;

/**
 * JPL Table 1 eccentricities at J2000, rounded to four decimal places.
 * Source: https://ssd.jpl.nasa.gov/planets/approx_pos.html
 */
export const NASA_JPL_ECCENTRICITIES = {
  Mercury: 0.2056,
  Venus: 0.0068,
  Earth: 0.0167,
  Mars: 0.0934,
  Jupiter: 0.0484,
  Saturn: 0.0539,
  Uranus: 0.0473,
  Neptune: 0.0086,
} as const;
