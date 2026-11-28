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

export function createOsculatingOrbit(
  body: Astronomy.Body,
  time: Astronomy.FlexibleDateTime,
  segments = 128,
): Vector3[] {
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

  return Array.from({ length: segments }, (_, index) => {
    const anomaly = start + FULL_CIRCLE_RADIANS * index / segments;
    return center.clone()
      .addScaledVector(perihelion, majorAxis * Math.cos(anomaly))
      .addScaledVector(transverse, minorAxis * Math.sin(anomaly))
      .multiplyScalar(AU_TO_SCENE_UNITS);
  });
}
