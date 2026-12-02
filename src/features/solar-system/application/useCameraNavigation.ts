import { useEffect, useRef, type ElementRef, type RefObject } from "react";
import type { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import type { PlanetData } from "@/data/planet-types";
import { sunData } from "@/data/planet-data";
import { getScenePosition } from "@/features/planet-rendering/domain/heliocentric-scene";
import {
  FLIGHT_DURATION_SECONDS,
  FOCUS_DISTANCE_RADII,
  OVERVIEW_CAMERA_POSITION,
  approachPose,
  sunBackdropDirection,
  surfaceZoomDistance,
  wheelLogFactor,
  type ApproachPlan,
  type CameraPose,
} from "@/features/solar-system/domain/camera-flight";
import { PLANET_BODY_MAP } from "@/utils/astronomy-calculations";
import { kmToSceneUnits } from "@/utils/physics-constants";

/** Near plane far from any body; it shrinks near a surface so close-ups are not clipped. */
export const BASE_NEAR_PLANE = 0.001;
const MIN_NEAR_PLANE = 1e-6;
/** Fraction of the pending wheel zoom applied per second (exponential smoothing rate). */
const ZOOM_SMOOTHING_RATE = 14;
/**
 * Longest frame step the flight advances by. It only trims real stalls (a hitch, a tab
 * coming back from the background); ordinary slow frame rates keep the flight at 3 s.
 */
const MAX_FLIGHT_STEP_SECONDS = 0.25;

const SUN_RADIUS = kmToSceneUnits(sunData.diameterInKm / 2);
const OVERVIEW_POSITION = new Vector3(...OVERVIEW_CAMERA_POSITION);
const ORIGIN = new Vector3();
const WORLD_UP = new Vector3(0, 1, 0);

export function bodyRadius(body: PlanetData): number {
  return kmToSceneUnits(body.diameterInKm / 2);
}

function orbitsSun(body: PlanetData | null): body is PlanetData {
  return body !== null && body.name !== "Sun";
}

function bodyCenter(body: PlanetData, timestamp: number, out: Vector3): Vector3 {
  if (body.name === "Sun") return out.set(0, 0, 0);
  return out.copy(getScenePosition(PLANET_BODY_MAP[body.name], new Date(timestamp)));
}

type Controls = ElementRef<typeof OrbitControls>;

/**
 * Drops OrbitControls' leftover damped rotation/pan. The controls are disabled during a
 * flight, so that momentum would otherwise be applied the moment the flight lands.
 * One update with a damping factor of 1 consumes it; the pose is then restored.
 */
function clearControlMomentum(controls: Controls, position: Vector3) {
  const savedPosition = position.clone();
  const savedTarget = controls.target.clone();
  const dampingFactor = controls.dampingFactor;
  controls.dampingFactor = 1;
  controls.update();
  controls.dampingFactor = dampingFactor;
  position.copy(savedPosition);
  controls.target.copy(savedTarget);
}

/** Camera height above a body's surface; Infinity when there is no body. */
function altitudeAbove(position: Vector3, body: PlanetData | null, center: Vector3): number {
  return body ? position.distanceTo(center) - bodyRadius(body) : Infinity;
}

/**
 * An approach to `body`, or (leaving) the same path run backwards out to the overview.
 * When it starts next to another body (`anchor`), the far end rides along with that body,
 * so switching planets departs smoothly instead of the old planet racing off-screen.
 */
type Flight = ApproachPlan & {
  body: PlanetData;
  leaving: boolean;
  elapsed: number;
  anchor: PlanetData | null;
  farPositionOffset: Vector3;
  farTargetOffset: Vector3;
};

/**
 * Drives the main camera: flies smoothly to the focused body (or back to the overview),
 * framed with the Sun behind it, then follows it along its orbit, turning with it so the
 * Sun stays in view. Wheel zoom is measured from the nearest surface so
 * a few notches cover AU-to-planet scale, and the near plane tightens near a surface.
 */
export function useCameraNavigation(
  controlsRef: RefObject<Controls | null>,
  focusedPlanet: PlanetData | null,
  simulationTime: RefObject<number>,
) {
  const { gl } = useThree();
  const eventsRoot = useThree((state) => state.events.connected) as HTMLElement | undefined;
  const lastFocus = useRef<PlanetData | null>(null);
  const flight = useRef<Flight | null>(null);
  const pendingZoom = useRef(0);
  const scratch = useRef({
    center: new Vector3(),
    flightCenter: new Vector3(),
    anchorCenter: new Vector3(),
    offset: new Vector3(),
    sunward: new Vector3(),
    lastSunward: new Vector3(),
    orbitTurn: new Quaternion(),
    pose: { target: new Vector3(), position: new Vector3() } as CameraPose,
  });

  useEffect(() => {
    // The canvas plus the HTML labels drei renders over it; UI panels sit outside this.
    const sceneArea = eventsRoot ?? gl.domElement.parentElement ?? gl.domElement;
    // Capture on window so this runs before OrbitControls' own wheel zoom, then stop it.
    const onWheel = (event: WheelEvent) => {
      if (!(event.target instanceof Node) || !sceneArea.contains(event.target)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (flight.current) return;
      pendingZoom.current += wheelLogFactor(event.deltaY, event.deltaMode);
    };
    window.addEventListener("wheel", onWheel, { capture: true, passive: false });
    return () => window.removeEventListener("wheel", onWheel, { capture: true });
  }, [gl, eventsRoot]);

  useFrame(({ camera }, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const {
      center, flightCenter, anchorCenter, offset, pose, sunward, lastSunward, orbitTurn,
    } = scratch.current;
    const timestamp = simulationTime.current;
    const target = controls.target;

    if (lastFocus.current !== focusedPlanet) {
      const previous = lastFocus.current;
      const interruptedFlight = flight.current !== null;
      lastFocus.current = focusedPlanet;
      clearControlMomentum(controls, camera.position);
      if (focusedPlanet) {
        bodyCenter(focusedPlanet, timestamp, flightCenter);
        if (previous) bodyCenter(previous, timestamp, anchorCenter);
        else anchorCenter.copy(ORIGIN);
        flight.current = {
          body: focusedPlanet,
          leaving: false,
          anchor: previous,
          farPositionOffset: camera.position.clone().sub(anchorCenter),
          farTargetOffset: target.clone().sub(anchorCenter),
          farPosition: camera.position.clone(),
          farTarget: target.clone(),
          nearDistance: bodyRadius(focusedPlanet) * FOCUS_DISTANCE_RADII,
          nearDirection: camera.position.clone().sub(flightCenter).normalize(),
          elapsed: 0,
        };
      } else if (previous && interruptedFlight) {
        // Mid-flight the camera is not yet facing the body, so the reverse path below would
        // snap the gaze. Fly forward from the current pose to the overview instead.
        bodyCenter(previous, timestamp, anchorCenter);
        flight.current = {
          body: sunData,
          leaving: false,
          anchor: previous,
          farPositionOffset: camera.position.clone().sub(anchorCenter),
          farTargetOffset: target.clone().sub(anchorCenter),
          farPosition: camera.position.clone(),
          farTarget: target.clone(),
          nearDistance: OVERVIEW_POSITION.length(),
          nearDirection: OVERVIEW_POSITION.clone().normalize(),
          elapsed: 0,
        };
      } else if (previous) {
        // Leave along the path an approach from the overview would take, in reverse,
        // starting from wherever the camera is now relative to the body.
        bodyCenter(previous, timestamp, flightCenter);
        flight.current = {
          body: previous,
          leaving: true,
          anchor: null,
          farPositionOffset: OVERVIEW_POSITION.clone(),
          farTargetOffset: ORIGIN.clone(),
          farPosition: OVERVIEW_POSITION.clone(),
          farTarget: ORIGIN.clone(),
          nearDistance: camera.position.distanceTo(flightCenter),
          nearDirection: camera.position.clone().sub(flightCenter).normalize(),
          elapsed: 0,
        };
      }
      pendingZoom.current = 0;
      controls.enabled = false;
    }

    if (focusedPlanet) bodyCenter(focusedPlanet, timestamp, center);
    else center.copy(ORIGIN);

    if (orbitsSun(focusedPlanet)) sunward.copy(center).normalize();

    const active = flight.current;
    if (active) {
      active.elapsed += Math.min(delta, MAX_FLIGHT_STEP_SECONDS);
      const progress = Math.min(active.elapsed / FLIGHT_DURATION_SECONDS, 1);
      bodyCenter(active.body, timestamp, flightCenter);
      if (active.anchor) {
        bodyCenter(active.anchor, timestamp, anchorCenter);
        active.farPosition.copy(anchorCenter).add(active.farPositionOffset);
        active.farTarget.copy(anchorCenter).add(active.farTargetOffset);
      }
      // Re-aim every frame: the body keeps moving along its orbit during the flight.
      if (!active.leaving && orbitsSun(active.body)) {
        sunBackdropDirection(flightCenter, WORLD_UP, active.nearDirection);
      }
      approachPose(active, flightCenter, active.leaving ? 1 - progress : progress, pose);
      target.copy(pose.target);
      camera.position.copy(pose.position);
      camera.lookAt(target);
      if (progress >= 1) {
        flight.current = null;
        controls.enabled = true;
        controls.update();
      }
    } else if (focusedPlanet) {
      // Follow: carry the camera with the body and turn it with the orbit, so the view
      // relative to the Sun–body line (including any user orbiting) is unchanged.
      offset.copy(camera.position).sub(target);
      if (orbitsSun(focusedPlanet)) offset.applyQuaternion(orbitTurn.setFromUnitVectors(lastSunward, sunward));
      target.copy(center);
      camera.position.copy(center).add(offset);
    }
    lastSunward.copy(sunward);

    const surfaceRadius = focusedPlanet
      ? bodyRadius(focusedPlanet)
      : target.distanceTo(ORIGIN) < SUN_RADIUS ? SUN_RADIUS : 0;

    if (!flight.current && pendingZoom.current !== 0) {
      const remaining = pendingZoom.current;
      const step = Math.abs(remaining) < 1e-4
        ? remaining
        : remaining * (1 - Math.exp(-ZOOM_SMOOTHING_RATE * delta));
      pendingZoom.current = remaining - step;
      const distance = camera.position.distanceTo(target);
      const next = surfaceZoomDistance(
        distance,
        surfaceRadius,
        step,
        controls.minDistance,
        controls.maxDistance,
      );
      offset.copy(camera.position).sub(target).setLength(next);
      camera.position.copy(target).add(offset);
    }

    if (camera instanceof PerspectiveCamera) {
      // Nearest surface: the followed body, plus, during a flight, the body being flown
      // to or left and the one the flight set off from (focusedPlanet alone is already
      // the destination, or null when leaving).
      let altitude = camera.position.distanceTo(target) - surfaceRadius;
      if (active) {
        altitude = Math.min(
          altitude,
          altitudeAbove(camera.position, active.body, flightCenter),
          altitudeAbove(camera.position, active.anchor, anchorCenter),
        );
      }
      const near = Math.min(BASE_NEAR_PLANE, Math.max(altitude * 0.1, MIN_NEAR_PLANE));
      if (Math.abs(near - camera.near) > camera.near * 0.05) {
        camera.near = near;
        camera.updateProjectionMatrix();
      }
    }
  });
}
