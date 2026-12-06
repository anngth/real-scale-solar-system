import * as Astronomy from "astronomy-engine";
import { Vector3 } from "three";
import { equatorialToScene } from "@/features/planet-rendering/domain/heliocentric-scene";
import type { MoonParent } from "@/features/moons/data/moon-data";

/**
 * Each moon's offset from the centre of its planet, in scene units, keyed by moon name.
 * Both sources are planet-centred and in the J2000 equatorial frame (EQJ):
 * GeoMoon is relative to Earth's centre, JupiterMoons to Jupiter's.
 */
export function getMoonOffsets(
  parent: MoonParent,
  time: Astronomy.FlexibleDateTime,
): Record<string, Vector3> {
  if (parent === "Earth") {
    return { Moon: equatorialToScene(Astronomy.GeoMoon(time)) };
  }
  const { io, europa, ganymede, callisto } = Astronomy.JupiterMoons(time);
  return {
    Io: equatorialToScene(io),
    Europa: equatorialToScene(europa),
    Ganymede: equatorialToScene(ganymede),
    Callisto: equatorialToScene(callisto),
  };
}

/** Points in a moon's orbit line. */
export const MOON_ORBIT_POINTS = 64;

/**
 * The path a moon traced over the full period before `timestamp`, as xyz triples
 * relative to its planet, written into `positions` (MOON_ORBIT_POINTS points). Drawn
 * as a closed loop; the gap between the last point and the first (where the moon is
 * now) is one sample, since real orbits drift slightly from one period to the next.
 */
export function writeMoonOrbit(
  parent: MoonParent,
  moonName: string,
  periodDays: number,
  timestamp: number,
  positions: Float32Array,
): Float32Array {
  const points = positions.length / 3;
  const periodMs = periodDays * 86_400_000;
  for (let index = 0; index < points; index++) {
    const time = new Date(timestamp - (periodMs * index) / points);
    getMoonOffsets(parent, time)[moonName].toArray(positions, index * 3);
  }
  return positions;
}
