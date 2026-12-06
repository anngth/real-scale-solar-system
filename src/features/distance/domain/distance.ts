import * as Astronomy from "astronomy-engine";
import { AU_IN_KM } from "@/utils/physics-constants";
import { PLANET_BODY_MAP } from "@/utils/astronomy-calculations";

/** Speed of light in vacuum (exact, by definition of the metre). */
export const SPEED_OF_LIGHT_KM_PER_S = 299_792.458;

/** Bodies that can be measured between, in the order the pickers list them. */
export const MEASURABLE_BODIES = [
  "Sun",
  "Mercury",
  "Venus",
  "Earth",
  "Moon",
  "Mars",
  "Jupiter",
  "Io",
  "Europa",
  "Ganymede",
  "Callisto",
  "Saturn",
  "Uranus",
  "Neptune",
] as const;

export type MeasurableBody = (typeof MEASURABLE_BODIES)[number];

type Vector = { x: number; y: number; z: number };

const GALILEAN_KEYS = {
  Io: "io",
  Europa: "europa",
  Ganymede: "ganymede",
  Callisto: "callisto",
} as const;

/**
 * Position of a body's centre relative to the Sun's, in AU (J2000 equatorial frame).
 * Same sources as the scene: HelioVector for the Sun, planets and the Moon, and
 * Jupiter's position plus JupiterMoons for the Galilean moons.
 */
export function heliocentricPositionAu(body: MeasurableBody, time: Astronomy.FlexibleDateTime): Vector {
  if (body === "Sun") return { x: 0, y: 0, z: 0 };
  if (body === "Moon") return Astronomy.HelioVector(Astronomy.Body.Moon, time);
  if (body in GALILEAN_KEYS) {
    const jupiter = Astronomy.HelioVector(Astronomy.Body.Jupiter, time);
    const moon = Astronomy.JupiterMoons(time)[GALILEAN_KEYS[body as keyof typeof GALILEAN_KEYS]];
    return { x: jupiter.x + moon.x, y: jupiter.y + moon.y, z: jupiter.z + moon.z };
  }
  return Astronomy.HelioVector(PLANET_BODY_MAP[body], time);
}

export type Distance = {
  km: number;
  au: number;
  /** Time light takes to cross the distance. */
  lightSeconds: number;
};

/** Straight-line distance between the centres of two bodies at `time`. */
export function measureDistance(
  from: MeasurableBody,
  to: MeasurableBody,
  time: Astronomy.FlexibleDateTime,
): Distance {
  const a = heliocentricPositionAu(from, time);
  const b = heliocentricPositionAu(to, time);
  const au = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const km = au * AU_IN_KM;
  return { km, au, lightSeconds: km / SPEED_OF_LIGHT_KM_PER_S };
}

const kmFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const millionFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const billionFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "384,400 km", "225.3 million km", "4.35 billion km". */
export function formatKm(km: number): string {
  if (km >= 1e9) return `${billionFormat.format(km / 1e9)} billion km`;
  if (km >= 1e7) return `${millionFormat.format(km / 1e6)} million km`;
  return `${kmFormat.format(km)} km`;
}

/** Four significant figures, e.g. "0.002570 AU", "1.524 AU", "30.07 AU". */
export function formatAu(au: number): string {
  if (au === 0) return "0 AU";
  return `${au.toPrecision(4)} AU`;
}

/** "1.28 s", "8 min 19 s", "4 h 10 min". */
export function formatLightTime(seconds: number): string {
  if (seconds < 60) return `${seconds < 10 ? seconds.toFixed(2) : seconds.toFixed(1)} s`;
  const totalSeconds = Math.round(seconds);
  if (totalSeconds < 3600) {
    return `${Math.floor(totalSeconds / 60)} min ${totalSeconds % 60} s`;
  }
  const totalMinutes = Math.round(seconds / 60);
  return `${Math.floor(totalMinutes / 60)} h ${totalMinutes % 60} min`;
}
