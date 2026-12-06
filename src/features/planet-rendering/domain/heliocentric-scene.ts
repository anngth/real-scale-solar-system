import * as Astronomy from "astronomy-engine";
import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import {
  AU_TO_SCENE_UNITS,
  FULL_CIRCLE_RADIANS,
  URANUS_ROTATION_PERIOD_DAYS,
} from "@/utils/physics-constants";

const meanEcliptic = Astronomy.Rotation_EQJ_ECL();

function eclipticToScene({ x, y, z }: Pick<Astronomy.Vector, "x" | "y" | "z">) {
  return new Vector3(x, z, -y);
}

/**
 * Converts a vector in Astronomy Engine's J2000 equatorial frame (EQJ, in AU) to scene
 * units, e.g. a moon's offset from its planet. Writes into `out` when given.
 */
export function equatorialToScene(
  vector: Pick<Astronomy.Vector, "x" | "y" | "z" | "t">,
  out = new Vector3(),
): Vector3 {
  const ecliptic = Astronomy.RotateVector(
    meanEcliptic,
    new Astronomy.Vector(vector.x, vector.y, vector.z, vector.t),
  );
  return out.set(ecliptic.x, ecliptic.z, -ecliptic.y).multiplyScalar(AU_TO_SCENE_UNITS);
}

export function getScenePosition(
  body: Astronomy.Body,
  time: Astronomy.FlexibleDateTime,
): Vector3 {
  const position = Astronomy.HelioVector(body, time);
  return eclipticToScene(Astronomy.RotateVector(meanEcliptic, position))
    .multiplyScalar(AU_TO_SCENE_UNITS);
}

export function getSceneOrientation(
  body: Astronomy.Body,
  time: Astronomy.FlexibleDateTime,
): Quaternion {
  const { north, ra, spin } = Astronomy.RotationAxis(body, time);
  // Lamy et al. retain the IAU J2000 meridian and revise Uranus's spin rate.
  const meridianAngle = body === Astronomy.Body.Uranus
    ? 203.81 + (360 / URANUS_ROTATION_PERIOD_DAYS) * north.t.tt
    : spin;
  const rightAscension = MathUtils.degToRad(ra * 15);
  const ascendingNode = new Astronomy.Vector(
    -Math.sin(rightAscension),
    Math.cos(rightAscension),
    0,
    north.t,
  );
  const pole = eclipticToScene(Astronomy.RotateVector(meanEcliptic, north));
  const meridian = eclipticToScene(Astronomy.RotateVector(meanEcliptic, ascendingNode))
    .applyAxisAngle(pole, MathUtils.degToRad(meridianAngle % 360));

  // The sphere's +X points to the prime meridian and its +Y to the IAU north pole.
  const side = new Vector3().crossVectors(meridian, pole);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(meridian, pole, side));
}

/** Points per side of the body in a focused orbit line (2× this in total). */
export const FOCUSED_ORBIT_POINTS_PER_SIDE = 128;
/** Spacing grows as (k/N)^power away from the body, so segments are tiny next to it. */
const FOCUSED_ORBIT_SPACING_POWER = 3;
const scratchOrbitPoint = new Vector3();

/**
 * Osculating (Keplerian) ellipse through the body at `time`, in AU, parameterised by
 * eccentric anomaly. `start` is the body's own anomaly, so pointAt(start) is the body.
 * pointAt writes into `out` (scene units) so callers can fill buffers without allocating.
 */
function osculatingEllipse(body: Astronomy.Body, time: Astronomy.FlexibleDateTime) {
  const state = Astronomy.RotateState(meanEcliptic, Astronomy.HelioState(body, time));
  const position = eclipticToScene(state);
  const velocity = eclipticToScene({ x: state.vx, y: state.vy, z: state.vz });
  const mu = Astronomy.MassProduct(Astronomy.Body.Sun) + Astronomy.MassProduct(body);
  const angularMomentum = new Vector3().crossVectors(position, velocity);
  const radialDirection = position.clone().normalize();
  const eccentricityVector = new Vector3().crossVectors(velocity, angularMomentum)
    .divideScalar(mu)
    .sub(radialDirection);
  const eccentricity = eccentricityVector.length();
  const majorAxis = 1 / (2 / position.length() - velocity.lengthSq() / mu);
  const minorAxis = majorAxis * Math.sqrt(1 - eccentricity ** 2);
  const perihelion = eccentricity > 1e-12
    ? eccentricityVector.clone().divideScalar(eccentricity)
    : radialDirection;
  const transverse = angularMomentum.normalize().cross(perihelion);
  const center = eccentricityVector.multiplyScalar(-majorAxis);
  const fromCenter = position.clone().sub(center);
  const start = Math.atan2(fromCenter.dot(transverse) / minorAxis, fromCenter.dot(perihelion) / majorAxis);

  return {
    start,
    pointAt: (anomaly: number, out = new Vector3()) => out.copy(center)
      .addScaledVector(perihelion, majorAxis * Math.cos(anomaly))
      .addScaledVector(transverse, minorAxis * Math.sin(anomaly))
      .multiplyScalar(AU_TO_SCENE_UNITS),
  };
}

export function createOsculatingOrbit(
  body: Astronomy.Body,
  time: Astronomy.FlexibleDateTime,
  segments = 128,
): Vector3[] {
  const { start, pointAt } = osculatingEllipse(body, time);
  return Array.from({ length: segments }, (_, index) =>
    pointAt(start + FULL_CIRCLE_RADIANS * index / segments));
}

/**
 * Orbit line for viewing a body up close. Points crowd around the body and thin out
 * away from it, so straight segments hug the true curve at planet scale (uniform
 * segments sag by many planet radii) while the far side stays smooth enough.
 * Writes 2 × pointsPerSide xyz points into `positions` in place (no per-call arrays, so
 * it can run every frame); the first point is the body's position.
 */
export function writeFocusedOrbit(
  body: Astronomy.Body,
  time: Astronomy.FlexibleDateTime,
  positions: Float32Array,
  pointsPerSide = FOCUSED_ORBIT_POINTS_PER_SIDE,
): Float32Array {
  const { start, pointAt } = osculatingEllipse(body, time);
  // Steps 0..N−1 run ahead of the body; N..2N−1 come back from the far side (−π) towards it.
  for (let index = 0; index < 2 * pointsPerSide; index++) {
    const step = index < pointsPerSide ? index : index - 2 * pointsPerSide;
    const anomaly = start
      + Math.PI * Math.sign(step) * Math.abs(step / pointsPerSide) ** FOCUSED_ORBIT_SPACING_POWER;
    pointAt(anomaly, scratchOrbitPoint).toArray(positions, index * 3);
  }
  return positions;
}

/** writeFocusedOrbit as an array of points (for tests and one-off use). */
export function createFocusedOrbit(
  body: Astronomy.Body,
  time: Astronomy.FlexibleDateTime,
  pointsPerSide = FOCUSED_ORBIT_POINTS_PER_SIDE,
): Vector3[] {
  const positions = writeFocusedOrbit(body, time, new Float32Array(pointsPerSide * 6), pointsPerSide);
  return Array.from({ length: pointsPerSide * 2 }, (_, index) =>
    new Vector3().fromArray(positions, index * 3));
}
