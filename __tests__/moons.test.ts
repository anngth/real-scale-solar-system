import { describe, expect, it } from "vitest";
import * as Astronomy from "astronomy-engine";
import { MOONS, moonsOf } from "@/features/moons/data/moon-data";
import { MOON_ORBIT_POINTS, getMoonOffsets, writeMoonOrbit } from "@/features/moons/domain/moon-positions";
import { HIDE_STEP_FRACTION, SHOW_STEP_FRACTION, isMoonVisible } from "@/features/moons/domain/moon-visibility";
import { getScenePosition } from "@/features/planet-rendering/domain/heliocentric-scene";
import { AU_IN_KM, AU_TO_SCENE_UNITS } from "@/utils/physics-constants";

const sceneToKm = (units: number) => (units / AU_TO_SCENE_UNITS) * AU_IN_KM;
const DAY_MS = 86_400_000;
/** Dates spread over a few Saros cycles and both ends of the supported range. */
const DATES = Array.from({ length: 60 }, (_, index) => new Date(Date.UTC(1750 + index * 9, index % 12, 1 + index)));

describe("moon positions", () => {
  it("keeps the Moon near the ecliptic and at its real distance from Earth", () => {
    for (const date of DATES) {
      const { Moon } = getMoonOffsets("Earth", date);
      const distanceKm = sceneToKm(Moon.length());
      expect(distanceKm).toBeGreaterThan(356_000);
      expect(distanceKm).toBeLessThan(407_000);
      // Ecliptic latitude ≤ ~5.3°; scene +Y is ecliptic north.
      expect(Math.abs(Moon.y) / Moon.length()).toBeLessThan(0.093);
    }
  });

  it("puts the Galilean moons at their orbital distances, near Jupiter's equator", () => {
    const semiMajorKm: Record<string, number> = {
      Io: 421_700,
      Europa: 671_034,
      Ganymede: 1_070_412,
      Callisto: 1_882_709,
    };
    for (const date of DATES) {
      const offsets = getMoonOffsets("Jupiter", date);
      for (const [name, semiMajor] of Object.entries(semiMajorKm)) {
        const offset = offsets[name];
        expect(Math.abs(sceneToKm(offset.length()) / semiMajor - 1)).toBeLessThan(0.03);
        // Jupiter's equator is ~1.3° from the ecliptic and these orbits lie close to it.
        expect(Math.abs(offset.y) / offset.length()).toBeLessThan(0.06);
      }
    }
  });

  it("matches the Moon's heliocentric position from Astronomy Engine", () => {
    const date = new Date("2026-12-06T00:00:00Z");
    const moonScene = getScenePosition(Astronomy.Body.Moon, date);
    const fromEarth = getScenePosition(Astronomy.Body.Earth, date).add(getMoonOffsets("Earth", date).Moon);
    expect(sceneToKm(moonScene.distanceTo(fromEarth))).toBeLessThan(1);
  });

  it("traces each orbit as a closed loop starting at the moon", () => {
    const timestamp = Date.parse("2026-12-06T00:00:00Z");
    for (const moon of MOONS) {
      const positions = writeMoonOrbit(moon.parent, moon.name, moon.periodDays, timestamp, new Float32Array(MOON_ORBIT_POINTS * 3));
      const current = getMoonOffsets(moon.parent, new Date(timestamp))[moon.name];
      expect(positions[0]).toBeCloseTo(current.x, 4);
      expect(positions[1]).toBeCloseTo(current.y, 4);
      expect(positions[2]).toBeCloseTo(current.z, 4);
    }
  });

  it("lists moons only for Earth and Jupiter", () => {
    expect(moonsOf("Earth").map((moon) => moon.name)).toEqual(["Moon"]);
    expect(moonsOf("Jupiter")).toHaveLength(4);
    expect(moonsOf("Saturn")).toEqual([]);
  });
});

describe("moon visibility at speed", () => {
  const io = moonsOf("Jupiter")[0];
  const periodMs = io.periodDays * DAY_MS;

  it("hides a moon that jumps too far per frame and shows it again once slower", () => {
    expect(isMoonVisible(periodMs * HIDE_STEP_FRACTION * 1.01, io.periodDays, true)).toBe(false);
    // Between the thresholds it keeps its state, so it does not flicker.
    const between = periodMs * (HIDE_STEP_FRACTION + SHOW_STEP_FRACTION) / 2;
    expect(isMoonVisible(between, io.periodDays, false)).toBe(false);
    expect(isMoonVisible(between, io.periodDays, true)).toBe(true);
    expect(isMoonVisible(periodMs * SHOW_STEP_FRACTION * 0.99, io.periodDays, false)).toBe(true);
  });

  it("treats backwards steps like forward ones and shows paused moons", () => {
    expect(isMoonVisible(-periodMs, io.periodDays, true)).toBe(false);
    expect(isMoonVisible(0, io.periodDays, false)).toBe(true);
  });
});
