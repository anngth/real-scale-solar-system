/** Exploration history - missions sent to the planet */
export interface ExplorationHistory {
  /** First flyby mission (e.g., "Mariner 4 (1965)") */
  firstFlyby?: string;
  /** First orbiter mission */
  firstOrbiter?: string;
  /** First lander mission */
  firstLander?: string;
  /** List of notable missions */
  notableMissions: string[];
}

export interface PlanetData {
  /** The name of the planet (e.g., "Earth"). */
  name: string;

  /** The diameter of the planet relative to Earth's diameter (Earth = 1). */
  diameterRelativeEarth: number;

  /** The actual diameter of the planet in kilometers. */
  diameterInKm: number;

  /** The orbital semi-major axis in kilometers. */
  distanceInKm: number;

  /** The orbital semi-major axis in astronomical units (AU). */
  distanceInAU: number;

  /** The orbital eccentricity of the planet (0 = circular, 1 = parabolic, >1 = hyperbolic). */
  eccentricity: number;

  /** Obliquity in degrees, measured from the orbit normal to the spin angular momentum. */
  axialTilt: number;

  /** The orbital inclination of the planet in degrees relative to the ecliptic plane (Earth's orbital plane = 0). */
  orbitalInclination: number;

  /** The color used to represent the planet in the visualization. */
  color: string;

  /** Path or URL to a texture image for the planet's surface. */
  texture: string;

  /** The orbital speed of the planet relative to Earth's orbital speed (Earth = 1). */
  orbitSpeedByEarth: number;

  /** The orbital speed of the planet in kilometers per hour (km/h). */
  orbitSpeedByKmH: number;

  /**
   * The time it takes for the planet to complete one orbit around the Sun (numeric value for calculations).
   * Source: JPL Planetary Physical Parameters
   * @example Mercury: 87.969, Earth: 365.256
   */
  orbitalPeriodDays: number;

  /**
   * The time it takes for the planet to complete one orbit around the Sun (display string for UI).
   * @deprecated Use orbitalPeriodDays for calculations
   * @example "88 Earth days", "365.25 days"
   */
  orbitalPeriod: string;

  /** Sidereal rotation period in Earth days. Negative values indicate retrograde spin. */
  rotationSpeedByDays: number;

  /** The equatorial rotation speed of the planet in kilometers per hour (km/h). */
  rotationSpeedByKmH: number;

  /** Indicates whether the planet has rings. */
  hasRings: boolean;

  /** The color of the planet's rings (empty string if no rings). */
  ringColor: string;

  /** The tilt of the planet's rings in degrees (0 if no rings). */
  ringTilt: number;

  /** A brief description of the planet. */
  description: string;

  /** The time from one local noon to the next, or a conventional day length for gas giants. */
  dayLength: string;

  /** A fun fact about the planet. */
  funFact: string;

  /** The temperature range on the planet. */
  temperature: string;

  /** The gravity on the planet in meters per second squared (m/s²). */
  gravity: string;

  /** Mass shown when the planets API is unavailable (NASA Planetary Fact Sheet), e.g. "5.97 × 10^24 kg". */
  mass?: string;

  /** Mean density shown when the planets API is unavailable, e.g. "5.51 g/cm³". */
  density?: string;

  /** The composition of the planet's atmosphere. */
  atmosphere: string;

  /** The number of moons the planet has. */
  moons: string;

  /** The year the planet was discovered. */
  yearDiscovered: string;

  /** Notable features or unique characteristics of the planet */
  notableFeatures: string[];

  /** Exploration history - missions sent to the planet (optional as some planets have limited exploration) */
  explorationHistory?: ExplorationHistory;
}
