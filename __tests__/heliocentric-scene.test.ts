import { Body } from "astronomy-engine";
import { Line3, MathUtils, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { planetData, sunData } from "@/data/planet-data";
import {
  createFocusedOrbit,
  createOsculatingOrbit,
  getSceneOrientation,
  getScenePosition,
} from "@/features/planet-rendering/domain/heliocentric-scene";
import { planetRingBands } from "@/features/planet-rendering/domain/planet-rings";
import { AU_IN_KM, AU_TO_SCENE_UNITS, kmToSceneUnits } from "@/utils/physics-constants";
import horizons from "./fixtures/horizons-vectors.json";

const auditDate = new Date("2026-11-29T05:00:00Z");
const secondsPerMinute = 60;
const samples = Object.entries(horizons.vectors).flatMap(([name, positions]) =>
  positions.map(([x, y, z], index) => ({
    body: Body[name as keyof typeof Body],
    date: horizons.dates[index],
    expected: new Vector3(x, z, -y),
  })),
);

describe("Heliocentric scene coordinates", () => {
  // Saturn and Neptune use system barycenters because Horizons center
  // ephemerides do not cover the start of the supported date range.
  it.each(samples)("$body agrees with Horizons at $date", ({ body, date, expected }) => {
    const actual = getScenePosition(body, new Date(date)).divideScalar(AU_TO_SCENE_UNITS);
    const angularError = MathUtils.radToDeg(actual.angleTo(expected)) * 60;
    const distanceError = Math.abs(actual.length() / expected.length() - 1);

    // The truncated planetary model differs by up to 2.1 arcminutes for Mercury
    // across these epochs. The rest of the planets remain below one arcminute.
    expect(angularError).toBeLessThan(body === Body.Mercury ? 2.2 : 1);
    expect(distanceError).toBeLessThan(0.0001);
  });

  it("retains Mercury's movement within one hour", () => {
    const later = new Date(auditDate.getTime() + 45 * secondsPerMinute * 1000);
    expect(getScenePosition(Body.Mercury, auditDate).distanceTo(
      getScenePosition(Body.Mercury, later),
    )).toBeGreaterThan(0.5);
  });

  it("draws an ellipse through Mercury with the Sun at a focus", () => {
    const points = createOsculatingOrbit(Body.Mercury, auditDate, 256);
    const distances = points.map((point) => point.length() / AU_TO_SCENE_UNITS);
    expect(points[0].distanceTo(getScenePosition(Body.Mercury, auditDate))).toBeLessThan(1e-8);
    expect(Math.min(...distances)).toBeCloseTo(0.3075, 3);
    expect(Math.max(...distances)).toBeCloseTo(0.4667, 3);
  });

  it("keeps a focused orbit line within a sliver of a planet radius of the planet's path", () => {
    const points = createFocusedOrbit(Body.Mars, auditDate);
    const marsRadius = kmToSceneUnits(planetData.find((p) => p.name === "Mars")!.diameterInKm / 2);
    // Points are stored as float32 (as the GPU buffer is), ~1e-4 units at 1.5 AU.
    expect(points[0].distanceTo(getScenePosition(Body.Mars, auditDate))).toBeLessThan(2e-4);

    const segment = new Line3();
    const closest = new Vector3();
    const distanceToLine = (point: Vector3) => Math.min(...points.map((start, index) => {
      segment.set(start, points[(index + 1) % points.length]);
      return segment.closestPointToPoint(point, true, closest).distanceTo(point);
    }));

    // Where Mars is 1 hour earlier/later (~0.6 scene units away) must still sit on the line.
    for (const hours of [-1, 1]) {
      const later = new Date(auditDate.getTime() + hours * 3_600_000);
      expect(distanceToLine(getScenePosition(Body.Mars, later))).toBeLessThan(marsRadius * 0.01);
    }
  });
});

describe("Body axes and physical scale", () => {
  it.each([
    [Body.Earth, 1],
    [Body.Mars, 1],
    [Body.Venus, -1],
    [Body.Uranus, -1],
  ])("gives %s the correct spin relative to its orbit", (body, expectedDirection) => {
    const later = new Date(auditDate.getTime() + 10 * secondsPerMinute * 1000);
    const orbitNormal = getScenePosition(body, auditDate)
      .cross(getScenePosition(body, later))
      .normalize();
    const directionOfSpin = new Vector3(1, 0, 0)
      .applyQuaternion(getSceneOrientation(body, auditDate))
      .cross(new Vector3(1, 0, 0).applyQuaternion(getSceneOrientation(body, later)));

    expect(Math.sign(directionOfSpin.dot(orbitNormal))).toBe(expectedDirection);
  });

  it("uses the updated Uranus rotation period", () => {
    const oneRotationLater = new Date(auditDate.getTime() + 17.247864 * 3600 * 1000);
    const first = getSceneOrientation(Body.Uranus, auditDate);
    const next = getSceneOrientation(Body.Uranus, oneRotationLater);
    expect(first.angleTo(next)).toBeLessThan(1e-6);
  });

  it("keeps the Sun tilted relative to the ecliptic", () => {
    const north = new Vector3(0, 1, 0);
    const solarPole = north.clone().applyQuaternion(getSceneOrientation(Body.Sun, auditDate));
    expect(MathUtils.radToDeg(north.angleTo(solarPole))).toBeCloseTo(7.25, 2);
  });

  it("uses one scale for the radii of the Earth, Sun and Jupiter's main ring", () => {
    const earth = planetData.find((planet) => planet.name === "Earth")!;
    const mainRing = planetRingBands.Jupiter!.find(([name]) => name === "Main")!;
    expect(kmToSceneUnits(AU_IN_KM)).toBe(1000);
    expect(kmToSceneUnits(earth.diameterInKm / 2)).toBeCloseTo(0.04259, 5);
    expect(kmToSceneUnits(sunData.diameterInKm / 2)).toBeCloseTo(4.65047, 5);
    expect(kmToSceneUnits(mainRing[1])).toBeCloseTo(0.82220, 5);
    expect(kmToSceneUnits(mainRing[2])).toBeCloseTo(0.86191, 5);
  });

  it("keeps local distance and velocity fields in their declared units", () => {
    const earth = planetData.find((planet) => planet.name === "Earth")!;
    expect(earth.orbitSpeedByEarth).toBe(1);
    expect(sunData.rotationSpeedByKmH).toBeCloseTo(7176.27, 2);
    for (const planet of planetData) {
      expect(planet.distanceInKm / AU_IN_KM).toBeCloseTo(planet.distanceInAU, 9);
      expect(planet.orbitSpeedByEarth).toBeCloseTo(
        planet.orbitSpeedByKmH / earth.orbitSpeedByKmH,
        9,
      );
    }
  });
});
