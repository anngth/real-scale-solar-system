import { Vector3, type Camera, type Object3D } from "three";

const viewPosition = new Vector3();

/** Distance from the camera to the object's origin along the view direction (≤ 0 when behind). */
export function getViewDepth(object: Object3D, camera: Camera): number {
  viewPosition.setFromMatrixPosition(object.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
  return -viewPosition.z;
}

/** CSS pixels covered by one scene unit at the given depth (perspective camera). */
export function pixelsPerSceneUnit(camera: Camera, viewportHeight: number, depth: number): number {
  return (camera.projectionMatrix.elements[5] * viewportHeight) / (2 * depth);
}
