import { describe, expect, it } from "vitest";
import { Body } from "astronomy-engine";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { getScenePosition } from "@/features/planet-rendering/domain/heliocentric-scene";
import { kmToSceneUnits } from "@/utils/physics-constants";
import {
  FLIGHT_DURATION_SECONDS,
  FOCUS_DISTANCE_RADII,
  SUN_BACKDROP_ELEVATION,
  SUN_BACKDROP_LEFT_OFFSET,
  approachPose,
  sunBackdropDirection,
  surfaceZoomDistance,
  wheelLogFactor,
  type ApproachPlan,
  type CameraPose,
} from "@/features/solar-system/domain/camera-flight";

const newPose = (): CameraPose => ({ target: new Vector3(), position: new Vector3() });

describe("approachPose", () => {
  const up = new Vector3(0, 1, 0);
  const t0 = Date.UTC(2026, 11, 2);
  const marsRadius = kmToSceneUnits(3389.5);
  const makePlan = (): ApproachPlan => ({
    farPosition: new Vector3(0, 2000, 4000),
    farTarget: new Vector3(),
    nearDistance: marsRadius * FOCUS_DISTANCE_RADII,
    nearDirection: sunBackdropDirection(getScenePosition(Body.Mars, new Date(t0)), up, new Vector3()),
  });

  it("starts at the far pose and ends framed on the body", () => {
    const plan = makePlan();
    const mars = getScenePosition(Body.Mars, new Date(t0));
    const start = approachPose(plan, mars, 0, newPose());
    expect(start.target.toArray()).toEqual([0, 0, 0]);
    expect(start.position.distanceTo(plan.farPosition)).toBeLessThan(1e-9);

    const end = approachPose(plan, mars, 1, newPose());
    expect(end.target.distanceTo(mars)).toBeLessThan(1e-12);
    expect(end.position.distanceTo(mars)).toBeCloseTo(plan.nearDistance);
  });

  // Simulates the flight at 60 fps with Mars moving at ×50,000 and measures how far the
  // body and the Sun move on an 800×600 screen per frame. The old pan-while-zooming path
  // whipped them across by hundreds to thousands of pixels mid-flight.
  it.each([false, true])("keeps on-screen motion steady (leaving: %s)", (leaving) => {
    const plan = makePlan();
    const camera = new PerspectiveCamera(60, 4 / 3, 1e-4, 1e6);
    const pose = newPose();
    const frames = Math.round(FLIGHT_DURATION_SECONDS * 60);
    let previous: { body: Vector3; sun: Vector3 } | null = null;
    let maxBody = 0;
    let maxSun = 0;
    const toScreen = (point: Vector3) => {
      const ndc = point.clone().project(camera);
      const visible = ndc.z < 1 && Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1;
      return visible ? new Vector3(ndc.x * 400, ndc.y * 300, 0) : null;
    };

    for (let frame = 0; frame <= frames; frame++) {
      const mars = getScenePosition(Body.Mars, new Date(t0 + (frame / 60) * 50_000 * 1000));
      if (!leaving) sunBackdropDirection(mars, up, plan.nearDirection);
      const progress = frame / frames;
      approachPose(plan, mars, leaving ? 1 - progress : progress, pose);
      camera.position.copy(pose.position);
      camera.lookAt(pose.target);
      camera.updateMatrixWorld();
      const body = toScreen(mars);
      const sun = toScreen(new Vector3());
      if (previous && body && previous.body) maxBody = Math.max(maxBody, body.distanceTo(previous.body));
      if (previous && sun && previous.sun) maxSun = Math.max(maxSun, sun.distanceTo(previous.sun));
      previous = { body: body!, sun: sun! };
    }

    expect(maxBody).toBeLessThan(10);
    expect(maxSun).toBeLessThan(80);
  });
});

describe("switching planets", () => {
  // Mars → Jupiter at ×50,000, starting from the framed Mars view. The far end of the
  // approach rides along with Mars (as the camera hook does); a fixed far end lets Mars
  // move its own viewing distance per frame, so the view lurched before the flight began.
  it("leaves the old planet and reaches the new one without a lurch", () => {
    const up = new Vector3(0, 1, 0);
    const t0 = Date.UTC(2026, 11, 2);
    const at = (body: Body, frame: number) =>
      getScenePosition(body, new Date(t0 + (frame / 60) * 50_000 * 1000));
    const mars0 = at(Body.Mars, 0);
    const startCamera = mars0.clone().addScaledVector(
      sunBackdropDirection(mars0, up, new Vector3()),
      kmToSceneUnits(3389.5) * FOCUS_DISTANCE_RADII,
    );
    const farPositionOffset = startCamera.clone().sub(mars0);
    const plan: ApproachPlan = {
      farPosition: startCamera.clone(),
      farTarget: mars0.clone(),
      nearDistance: kmToSceneUnits(69_911) * FOCUS_DISTANCE_RADII,
      nearDirection: new Vector3(),
    };
    const camera = new PerspectiveCamera(60, 4 / 3, 1e-5, 1e6);
    const pose = newPose();
    const frames = Math.round(FLIGHT_DURATION_SECONDS * 60);
    const screen = (point: Vector3) => {
      const ndc = point.clone().project(camera);
      return ndc.z < 1 && Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1
        ? new Vector3(ndc.x * 400, ndc.y * 300, 0)
        : null;
    };
    let previous: Record<string, Vector3 | null> = {};
    let maxMove = 0;
    let maxTurn = 0;
    const lastView = new Vector3();

    for (let frame = 0; frame <= frames; frame++) {
      const mars = at(Body.Mars, frame);
      const jupiter = at(Body.Jupiter, frame);
      plan.farPosition.copy(mars).add(farPositionOffset);
      plan.farTarget.copy(mars);
      sunBackdropDirection(jupiter, up, plan.nearDirection);
      approachPose(plan, jupiter, frame / frames, pose);
      if (frame === 0) expect(pose.position.distanceTo(startCamera)).toBeLessThan(1e-9);
      const view = pose.target.clone().sub(pose.position).normalize();
      if (frame > 0) maxTurn = Math.max(maxTurn, view.angleTo(lastView));
      lastView.copy(view);
      camera.position.copy(pose.position);
      camera.lookAt(pose.target);
      camera.updateMatrixWorld();
      const now = { mars: screen(mars), jupiter: screen(jupiter) };
      for (const key of ["mars", "jupiter"] as const) {
        const before = previous[key];
        const current = now[key];
        if (before && current) maxMove = Math.max(maxMove, current.distanceTo(before));
      }
      previous = now;
    }

    // The peak is the eased turn from Mars towards Jupiter; a fixed far end gives ~180 px.
    expect(maxMove).toBeLessThan(60);
    // Sliding the look-at point through space spun the view ~90° in the first frames.
    expect(maxTurn).toBeLessThan(MathUtils.degToRad(4));
  });
});

describe("surfaceZoomDistance", () => {
  it("scales the altitude above the surface, not the centre distance", () => {
    // Radius 1, altitude 1; halving altitude gives distance 1.5.
    expect(surfaceZoomDistance(2, 1, Math.log(0.5), 0, 100)).toBeCloseTo(1.5);
  });

  it("never passes the surface and respects limits", () => {
    expect(surfaceZoomDistance(1.1, 1, -50, 1.02, 100)).toBeCloseTo(1.02);
    expect(surfaceZoomDistance(50, 1, 10, 0, 100)).toBe(100);
  });
});

describe("wheelLogFactor", () => {
  it("normalises line and page deltas to pixels; positive zooms out", () => {
    expect(wheelLogFactor(100, 0)).toBeCloseTo(0.4);
    expect(wheelLogFactor(-3, 1)).toBeCloseTo(-0.192);
    expect(wheelLogFactor(1, 2)).toBeCloseTo(3.2);
  });
});

describe("sunBackdropDirection", () => {
  it("puts the camera beyond the body so the Sun shows up and to the left of it", () => {
    const up = new Vector3(0, 1, 0);
    const body = new Vector3(1500, 0, -400);
    const dir = sunBackdropDirection(body, up, new Vector3());
    expect(dir.length()).toBeCloseTo(1);
    expect(dir.dot(body)).toBeGreaterThan(0); // far side from the Sun
    expect(Math.asin(dir.y)).toBeCloseTo(SUN_BACKDROP_ELEVATION);

    // Look from the camera at the body and place the Sun in screen terms.
    const camera = body.clone().addScaledVector(dir, 0.1);
    const view = body.clone().sub(camera).normalize();
    const right = new Vector3().crossVectors(view, up).normalize();
    const screenUp = new Vector3().crossVectors(right, view);
    const toSun = camera.clone().negate().normalize();
    const horizontal = Math.atan2(toSun.dot(right), toSun.dot(view));
    const vertical = Math.asin(toSun.dot(screenUp));
    // Left of centre by about the swing (the elevation skews the projection slightly).
    expect(horizontal).toBeCloseTo(-SUN_BACKDROP_LEFT_OFFSET, 1);
    expect(vertical).toBeGreaterThan(0);
    expect(vertical).toBeLessThan(MathUtils.degToRad(30)); // inside the 60° vertical FOV
  });
});
