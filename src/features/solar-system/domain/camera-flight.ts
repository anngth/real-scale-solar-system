import { MathUtils, Quaternion, Vector3 } from "three";
import { easeInOutCubic } from "@/utils/easing-functions";

/** Camera distance from a focused body's centre, in body radii (~1/3 of the screen height at 60° FOV). */
export const FOCUS_DISTANCE_RADII = 6;
/** Closest the camera may get to a body's centre, in body radii. */
export const MIN_SURFACE_DISTANCE_RADII = 1.02;
export const FLIGHT_DURATION_SECONDS = 3;
/** Natural-log change in altitude per wheel pixel: one ~100px notch ≈ ×1.5. */
export const ZOOM_LOG_PER_PIXEL = 0.004;
/** How far above the Sun–body line the camera sits, so the Sun shows above the body in frame. */
export const SUN_BACKDROP_ELEVATION = MathUtils.degToRad(15);
/** How far the camera swings around the body (about `up`) so the Sun shows up-left of it, not straight above. */
export const SUN_BACKDROP_LEFT_OFFSET = MathUtils.degToRad(12);
/** Share of the flight spent turning to look at the body (the camera barely moves meanwhile). */
const LOOK_SHARE = 0.4;
/** Share of the flight that passes before the camera starts closing in. */
const ZOOM_DELAY = 0.3;

const DOM_DELTA_LINE = 1;
const DOM_DELTA_PAGE = 2;

/** An approach from a far camera pose to a close view of a (possibly moving) body. */
export interface ApproachPlan {
  /** Camera position at the far end. */
  farPosition: Vector3;
  /** Where the camera looks at the far end. */
  farTarget: Vector3;
  /** Camera distance from the body's centre at the near end. */
  nearDistance: number;
  /** Unit direction from the body to the camera at the near end. */
  nearDirection: Vector3;
}

export interface CameraPose {
  target: Vector3;
  position: Vector3;
}

function easeInOutSine(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

const scratchOffset = new Vector3();
const scratchTurn = new Quaternion();
const scratchPartialTurn = new Quaternion();
const scratchFarLook = new Vector3();
const scratchNearLook = new Vector3();

/**
 * Camera pose at approach progress t ∈ [0, 1] (0 = far, 1 = near), measured around
 * the body's current centre. The camera first turns to look at the body, then closes
 * in on a log scale while swinging round to the near direction, so the body stays
 * centred and on-screen motion stays steady from AU scale down to planet scale.
 * Run t from 1 to 0 to leave a body the same way in reverse.
 */
export function approachPose(
  plan: ApproachPlan,
  bodyCenter: Vector3,
  t: number,
  out: CameraPose,
): CameraPose {
  const progress = Math.min(Math.max(t, 0), 1);
  // Sine easing peaks at ~1.6× the average turn rate (cubic peaks at 3×), so a large
  // turn, e.g. from one planet to another, never whips the view.
  const lookT = easeInOutSine(Math.min(progress / LOOK_SHARE, 1));
  const zoomT = easeInOutCubic(Math.max((progress - ZOOM_DELAY) / (1 - ZOOM_DELAY), 0));

  scratchOffset.copy(plan.farPosition).sub(bodyCenter);
  const farDistance = Math.max(scratchOffset.length(), Number.EPSILON);
  scratchOffset.divideScalar(farDistance);
  const distance = Math.exp(
    Math.log(farDistance) + (Math.log(plan.nearDistance) - Math.log(farDistance)) * zoomT,
  );
  scratchTurn.setFromUnitVectors(scratchOffset, plan.nearDirection);
  scratchOffset.applyQuaternion(scratchPartialTurn.identity().slerp(scratchTurn, zoomT));
  out.position.copy(bodyCenter).addScaledVector(scratchOffset, distance);

  // Turn the gaze by angle, not by sliding the look-at point through space: when the
  // camera starts right next to another planet, a point sliding towards a far body
  // swings the view almost all the way in the first few frames.
  scratchFarLook.copy(plan.farTarget).sub(out.position);
  scratchNearLook.copy(bodyCenter).sub(out.position);
  const farLookDistance = scratchFarLook.length();
  const nearLookDistance = scratchNearLook.length();
  if (farLookDistance < Number.EPSILON || lookT >= 1) {
    out.target.copy(bodyCenter);
    return out;
  }
  scratchFarLook.divideScalar(farLookDistance);
  scratchNearLook.divideScalar(Math.max(nearLookDistance, Number.EPSILON));
  scratchTurn.setFromUnitVectors(scratchFarLook, scratchNearLook);
  scratchFarLook.applyQuaternion(scratchPartialTurn.identity().slerp(scratchTurn, lookT));
  out.target.copy(out.position).addScaledVector(
    scratchFarLook,
    farLookDistance + (nearLookDistance - farLookDistance) * lookT,
  );
  return out;
}

/**
 * New orbit distance after zooming by a log factor, measured from the body's surface,
 * so steps shrink as the camera nears the surface and never pass through it.
 */
export function surfaceZoomDistance(
  distance: number,
  surfaceRadius: number,
  logFactor: number,
  minDistance: number,
  maxDistance: number,
): number {
  const altitude = Math.max(distance - surfaceRadius, Number.EPSILON);
  const next = surfaceRadius + altitude * Math.exp(logFactor);
  return Math.min(Math.max(next, minDistance), maxDistance);
}

/** Log zoom factor for a wheel event; positive zooms out. */
export function wheelLogFactor(deltaY: number, deltaMode: number): number {
  const pixels = deltaMode === DOM_DELTA_LINE
    ? deltaY * 16
    : deltaMode === DOM_DELTA_PAGE
      ? deltaY * 800
      : deltaY;
  return pixels * ZOOM_LOG_PER_PIXEL;
}

/** Default camera position for the whole-system view (looking at the Sun). */
export const OVERVIEW_CAMERA_POSITION: [number, number, number] = [0, 2000, 4000];

/**
 * Direction from a body to the camera that puts the Sun (at the origin) behind the body
 * and slightly up-left of it on screen: the camera sits on the far side of the body,
 * swung around `up` by SUN_BACKDROP_LEFT_OFFSET and raised by SUN_BACKDROP_ELEVATION,
 * so looking at the body also looks towards the Sun.
 */
export function sunBackdropDirection(bodyPosition: Vector3, up: Vector3, out: Vector3): Vector3 {
  // A clockwise swing (seen from above) moves the Sun to the left of the view centre.
  out.copy(bodyPosition).normalize().applyAxisAngle(up, -SUN_BACKDROP_LEFT_OFFSET);
  return out
    .multiplyScalar(Math.cos(SUN_BACKDROP_ELEVATION))
    .addScaledVector(up, Math.sin(SUN_BACKDROP_ELEVATION))
    .normalize();
}
