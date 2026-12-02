import { describe, expect, it } from "vitest";
import { Object3D, PerspectiveCamera } from "three";
import {
  getViewDepth,
  pixelsPerSceneUnit,
} from "@/features/planet-rendering/domain/screen-scale";

describe("screen-scale", () => {
  it("converts scene units to pixels for a perspective camera", () => {
    const camera = new PerspectiveCamera(90, 1, 0.1, 1000);
    camera.position.set(0, 0, 10);
    camera.updateMatrixWorld();
    const target = new Object3D();
    target.updateMatrixWorld();

    const depth = getViewDepth(target, camera);
    expect(depth).toBeCloseTo(10);
    // With a 90° FOV the visible half-height at depth 10 is 10 units = 300 px of a 600 px viewport.
    expect(pixelsPerSceneUnit(camera, 600, depth)).toBeCloseTo(30);
  });
});
