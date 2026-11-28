import { PlanetData } from "@/data/planet-types";
import { validateAllPlanets } from "@/utils/validate-planet-data";
import {
  AU_IN_KM,
  NASA_JPL_ECCENTRICITIES,
  NASA_JPL_ORBITAL_PERIODS,
  URANUS_ROTATION_PERIOD_DAYS,
} from "@/utils/physics-constants";

// Mean/equatorial sizes and sidereal periods: https://ssd.jpl.nasa.gov/planets/phys_par.html
// Semi-major axes, inclinations and eccentricities: https://ssd.jpl.nasa.gov/planets/approx_pos.html
// Mean orbital speeds and solar days: https://nssdc.gsfc.nasa.gov/planetary/factsheet/index.html
const EARTH_DIAMETER_KM = 12_742;
const EARTH_MEAN_ORBITAL_SPEED_KM_S = 29.8;

type PlanetReference = Omit<
  PlanetData,
  | "diameterRelativeEarth"
  | "distanceInKm"
  | "orbitSpeedByEarth"
  | "orbitSpeedByKmH"
  | "rotationSpeedByKmH"
> & {
  equatorialRadiusKm: number;
  meanOrbitalSpeedKmS: number;
};

function withDerivedMeasurements({
  equatorialRadiusKm,
  meanOrbitalSpeedKmS,
  ...planet
}: PlanetReference): PlanetData {
  return {
    ...planet,
    diameterRelativeEarth: planet.diameterInKm / EARTH_DIAMETER_KM,
    distanceInKm: planet.distanceInAU * AU_IN_KM,
    orbitSpeedByEarth: meanOrbitalSpeedKmS / EARTH_MEAN_ORBITAL_SPEED_KM_S,
    orbitSpeedByKmH: meanOrbitalSpeedKmS * 3600,
    rotationSpeedByKmH: 2 * Math.PI * equatorialRadiusKm / (24 * Math.abs(planet.rotationSpeedByDays)),
  };
}

export const sunData = withDerivedMeasurements({
  name: "Sun",
  description: "The star at the center of our Solar System",
  funFact: "The Sun contains 99.86% of the mass in the Solar System",
  color: "#FDB813",
  diameterInKm: 1_391_400,
  equatorialRadiusKm: 695_700,
  distanceInAU: 0,
  meanOrbitalSpeedKmS: 0,
  temperature: "5,500°C (surface), 15 million°C (core)",
  gravity: "274 m/s²",
  atmosphere: "Hot plasma of hydrogen (73%) and helium (25%)",
  orbitalPeriodDays: 0, // Sun doesn't orbit (in heliocentric model)
  rotationSpeedByDays: 25.38,
  hasRings: false,
  ringColor: "",
  ringTilt: 0,
  texture: "",
  orbitalPeriod: "225-250 million years around the Milky Way",
  dayLength: "About 25 days at the equator and 36 at the poles",
  moons: "None",
  yearDiscovered: "Prehistoric",
  eccentricity: 0,
  axialTilt: 7.25,
  orbitalInclination: 0,
  notableFeatures: [
    "Contains 99.86% of the Solar System's mass",
    "Core temperature reaches 15 million°C",
    "Light takes 8 minutes to reach Earth",
    "About 4.6 billion years old (middle-aged star)",
    "Will become a red giant in about 5 billion years",
  ],
});

const planetReferences: PlanetReference[] = [
  {
    name: "Mercury",
    color: "#9c9c9c",
    diameterInKm: 4_879,
    equatorialRadiusKm: 2_440.53,
    distanceInAU: 0.38709927,
    meanOrbitalSpeedKmS: 47.4,
    orbitalPeriodDays: NASA_JPL_ORBITAL_PERIODS.Mercury,
    rotationSpeedByDays: 58.6462,
    hasRings: false,
    ringColor: "",
    ringTilt: 0,
    texture: "",
    description: "The smallest and innermost planet in the Solar System",
    orbitalPeriod: "88 Earth days",
    dayLength: "176 Earth days",
    funFact: "Despite being closest to the Sun, Mercury has ice in its craters",
    temperature: "-173°C to 427°C",
    gravity: "3.7 m/s²",
    atmosphere: "Very thin, mostly oxygen, sodium, hydrogen",
    moons: "0",
    yearDiscovered: "Prehistoric",
    eccentricity: NASA_JPL_ECCENTRICITIES.Mercury,
    axialTilt: 0.034,
    orbitalInclination: 7.005,
    notableFeatures: [
      "Smallest planet in the Solar System",
      "Has ice in permanently shadowed craters despite extreme heat",
      "Most cratered planet due to lack of atmosphere",
      "Has a massive iron core (about 85% of its radius)",
    ],
    explorationHistory: {
      firstFlyby: "Mariner 10 (1974)",
      firstOrbiter: "MESSENGER (2011)",
      notableMissions: ["Mariner 10", "MESSENGER", "BepiColombo (ongoing)"],
    },
  },
  {
    name: "Venus",
    color: "#E6E6FA",
    diameterInKm: 12_104,
    equatorialRadiusKm: 6_051.8,
    distanceInAU: 0.72333566,
    meanOrbitalSpeedKmS: 35.0,
    orbitalPeriodDays: NASA_JPL_ORBITAL_PERIODS.Venus,
    rotationSpeedByDays: -243.018,
    hasRings: false,
    ringColor: "",
    ringTilt: 0,
    texture: "",
    description: "Second planet from the Sun, often called Earth's sister",
    orbitalPeriod: "225 Earth days",
    dayLength: "116.75 Earth days",
    funFact: "Venus rotates in the opposite direction to most planets",
    temperature: "462°C (constant)",
    gravity: "8.87 m/s²",
    atmosphere: "96.5% CO2, 3.5% N2",
    moons: "0",
    yearDiscovered: "Prehistoric",
    eccentricity: NASA_JPL_ECCENTRICITIES.Venus,
    axialTilt: 177.4,
    orbitalInclination: 3.395,
    notableFeatures: [
      "Rotates backwards (retrograde rotation)",
      "Hottest planet despite not being closest to Sun",
      "Surface pressure is 92 times Earth's",
      "A day on Venus is longer than its year",
      "Covered by thick sulfuric acid clouds",
    ],
    explorationHistory: {
      firstFlyby: "Mariner 2 (1962)",
      firstOrbiter: "Venera 9 (1975)",
      firstLander: "Venera 7 (1970)",
      notableMissions: [
        "Venera program",
        "Magellan",
        "Venus Express",
        "Akatsuki",
      ],
    },
  },
  {
    name: "Earth",
    color: "#4B6CB7",
    diameterInKm: EARTH_DIAMETER_KM,
    equatorialRadiusKm: 6_378.1366,
    distanceInAU: 1.00000261,
    meanOrbitalSpeedKmS: EARTH_MEAN_ORBITAL_SPEED_KM_S,
    orbitalPeriodDays: NASA_JPL_ORBITAL_PERIODS.Earth,
    rotationSpeedByDays: 0.99726968,
    hasRings: false,
    ringColor: "",
    ringTilt: 0,
    texture: "",
    description:
      "Our home planet, the only known world with liquid water oceans",
    orbitalPeriod: "365.25 days",
    dayLength: "24 hours",
    funFact: "Earth's magnetic field protects it from solar wind",
    temperature: "-89.2°C to 56.7°C",
    gravity: "9.8 m/s²",
    atmosphere: "78% N2, 21% O2, 1% Ar",
    moons: "1",
    yearDiscovered: "Prehistoric",
    eccentricity: NASA_JPL_ECCENTRICITIES.Earth,
    axialTilt: 23.44,
    orbitalInclination: 0.0,
    notableFeatures: [
      "Only known planet with liquid water on its surface",
      "Has a protective magnetic field",
      "Only planet known to harbor life",
      "70% of surface covered by oceans",
      "Has plate tectonics actively reshaping its surface",
    ],
    explorationHistory: {
      notableMissions: ["Apollo program", "ISS", "Countless satellites"],
    },
  },
  {
    name: "Mars",
    color: "#d14b28",
    diameterInKm: 6_779,
    equatorialRadiusKm: 3_396.19,
    distanceInAU: 1.52371034,
    meanOrbitalSpeedKmS: 24.1,
    orbitalPeriodDays: NASA_JPL_ORBITAL_PERIODS.Mars,
    rotationSpeedByDays: 1.02595676,
    hasRings: false,
    ringColor: "",
    ringTilt: 0,
    texture: "",
    description:
      "The Red Planet with the largest dust storms in the solar system",
    orbitalPeriod: "687 Earth days",
    dayLength: "24 hours 39 minutes",
    funFact: "Mars has seasons similar to Earth due to its axial tilt",
    temperature: "-125°C to 20°C",
    gravity: "3.71 m/s²",
    atmosphere: "95.3% CO2, 2.7% N2, 1.6% Ar",
    moons: "2",
    yearDiscovered: "Prehistoric",
    eccentricity: NASA_JPL_ECCENTRICITIES.Mars,
    axialTilt: 25.2,
    orbitalInclination: 1.85,
    notableFeatures: [
      "Home to Olympus Mons - largest volcano in Solar System",
      "Has the largest canyon system (Valles Marineris)",
      "Evidence of ancient water flows on surface",
      "Has two small moons: Phobos and Deimos",
      "Most explored planet after Earth",
    ],
    explorationHistory: {
      firstFlyby: "Mariner 4 (1965)",
      firstOrbiter: "Mariner 9 (1971)",
      firstLander: "Viking 1 (1976)",
      notableMissions: [
        "Viking",
        "Spirit & Opportunity",
        "Curiosity",
        "Perseverance",
        "Ingenuity helicopter",
      ],
    },
  },
  {
    name: "Jupiter",
    color: "#D8CA9D",
    diameterInKm: 139_822,
    equatorialRadiusKm: 71_492,
    distanceInAU: 5.202887,
    meanOrbitalSpeedKmS: 13.1,
    orbitalPeriodDays: NASA_JPL_ORBITAL_PERIODS.Jupiter,
    rotationSpeedByDays: 0.41354,
    hasRings: true,
    ringColor: "#a67c52",
    ringTilt: 0,
    texture: "",
    description:
      "The largest planet in the Solar System with the Great Red Spot",
    orbitalPeriod: "12 Earth years",
    dayLength: "About 9.93 hours",
    funFact: "Jupiter's Great Red Spot is a storm larger than Earth",
    temperature: "-108°C",
    gravity: "24.79 m/s²",
    atmosphere: "89.8% H2, 10.2% He",
    // NASA Science confirmed satellite totals, checked November 2026.
    moons: "115",
    yearDiscovered: "Prehistoric",
    eccentricity: NASA_JPL_ECCENTRICITIES.Jupiter,
    axialTilt: 3.13,
    orbitalInclination: 1.303,
    notableFeatures: [
      "Largest planet in the Solar System",
      "Great Red Spot - storm larger than Earth lasting 400+ years",
      "Its four largest moons are Io, Europa, Ganymede and Callisto",
      "Strong magnetic field - 20,000 times stronger than Earth's",
      "Acts as a cosmic vacuum cleaner protecting inner planets",
    ],
    explorationHistory: {
      firstFlyby: "Pioneer 10 (1973)",
      firstOrbiter: "Galileo (1995)",
      notableMissions: [
        "Pioneer 10 & 11",
        "Voyager 1 & 2",
        "Galileo",
        "Juno (ongoing)",
      ],
    },
  },
  {
    name: "Saturn",
    color: "#f5deb3",
    diameterInKm: 116_464,
    equatorialRadiusKm: 60_268,
    distanceInAU: 9.53667594,
    meanOrbitalSpeedKmS: 9.7,
    orbitalPeriodDays: NASA_JPL_ORBITAL_PERIODS.Saturn,
    rotationSpeedByDays: 0.44401,
    hasRings: true,
    ringColor: "#F5DEB3",
    ringTilt: 0,
    texture: "",
    description: "Known for its spectacular ring system",
    orbitalPeriod: "29 Earth years",
    dayLength: "About 10.7 hours",
    funFact: "Saturn's rings are made mostly of ice particles",
    temperature: "-139°C",
    gravity: "10.44 m/s²",
    atmosphere: "96.3% H2, 3.25% He",
    moons: "293",
    yearDiscovered: "Prehistoric",
    eccentricity: NASA_JPL_ECCENTRICITIES.Saturn,
    axialTilt: 26.7,
    orbitalInclination: 2.485,
    notableFeatures: [
      "Most spectacular ring system in the Solar System",
      "Least dense planet - would float on water",
      "Titan, its largest moon, has a thick atmosphere",
      "Hexagonal storm pattern at its north pole",
      "Rings are mostly water ice with some rocky debris",
    ],
    explorationHistory: {
      firstFlyby: "Pioneer 11 (1979)",
      firstOrbiter: "Cassini (2004)",
      notableMissions: ["Pioneer 11", "Voyager 1 & 2", "Cassini-Huygens"],
    },
  },
  {
    name: "Uranus",
    color: "#afeeee",
    diameterInKm: 50_724,
    equatorialRadiusKm: 25_559,
    distanceInAU: 19.18916464,
    meanOrbitalSpeedKmS: 6.8,
    orbitalPeriodDays: NASA_JPL_ORBITAL_PERIODS.Uranus,
    rotationSpeedByDays: URANUS_ROTATION_PERIOD_DAYS,
    hasRings: true,
    ringColor: "#2F2F2F",
    ringTilt: 0,
    texture: "",
    description: "An ice giant with a unique sideways rotation",
    orbitalPeriod: "84 Earth years",
    dayLength: "About 17.25 hours",
    funFact: "Uranus rotates on its side, making its axial tilt 98 degrees",
    temperature: "-224°C",
    gravity: "8.69 m/s²",
    atmosphere: "82.5% H2, 15.2% He, 2.3% CH4",
    moons: "29",
    yearDiscovered: "1781",
    eccentricity: NASA_JPL_ECCENTRICITIES.Uranus,
    axialTilt: 97.8,
    orbitalInclination: 0.773,
    notableFeatures: [
      "Rotates on its side with 98° axial tilt",
      "Coldest planetary atmosphere in Solar System (-224°C)",
      "Has faint ring system discovered in 1977",
      "Its moons are named for characters from Shakespeare and Alexander Pope",
      "Rotates backwards (retrograde) like Venus",
    ],
    explorationHistory: {
      firstFlyby: "Voyager 2 (1986)",
      notableMissions: ["Voyager 2 (only spacecraft to visit)"],
    },
  },
  {
    name: "Neptune",
    color: "#4169e1",
    diameterInKm: 49_244,
    equatorialRadiusKm: 24_764,
    distanceInAU: 30.06992276,
    meanOrbitalSpeedKmS: 5.4,
    orbitalPeriodDays: NASA_JPL_ORBITAL_PERIODS.Neptune,
    rotationSpeedByDays: 0.67125,
    hasRings: true,
    ringColor: "#1A1A1A",
    ringTilt: 0,
    texture: "",
    description: "The windiest planet with speeds reaching 2,100 km/h",
    orbitalPeriod: "165 Earth years",
    dayLength: "About 16.11 hours",
    funFact: "Neptune has the strongest winds in the Solar System",
    temperature: "-214°C",
    gravity: "11.15 m/s²",
    atmosphere: "80% H2, 19% He, 1% CH4",
    moons: "16",
    yearDiscovered: "1846",
    eccentricity: NASA_JPL_ECCENTRICITIES.Neptune,
    axialTilt: 28.3,
    orbitalInclination: 1.77,
    notableFeatures: [
      "Strongest winds in Solar System (2,100 km/h)",
      "Has a Great Dark Spot similar to Jupiter's storm",
      "Farthest planet from the Sun",
      "Its largest moon, Triton, is likely a captured Kuiper Belt object",
      "Emits more heat than it receives from the Sun",
    ],
    explorationHistory: {
      firstFlyby: "Voyager 2 (1989)",
      notableMissions: ["Voyager 2 (only spacecraft to visit)"],
    },
  },
];

export const planetData = planetReferences.map(withDerivedMeasurements);

// Validate planet data on module load (client-side only)
if (typeof window !== "undefined") {
  try {
    validateAllPlanets(planetData);
  } catch (error) {
    console.error("Failed to load planet data:", error);
    // Only throw in development mode
    if (process.env.NODE_ENV === "development") {
      throw error;
    }
  }
}
