"use client";

import { PlanetData } from "@/data/planet-types";
import { useThree, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Group, Vector3 } from "three";
import { kmToSceneUnits } from "@/utils/physics-constants";

/** Gap in CSS pixels between the top of the body's disk and the bottom of its label. */
const LABEL_GAP_PX = 8;

/**
 * Keeps a label above its body in screen space. The offset is in pixels,
 * so the label clears the body at any zoom level, viewport size or view angle.
 */
export function useGetLabelDistance({
  planet,
  minClearancePx = 0,
}: {
  planet: Pick<PlanetData, "diameterInKm">;
  /** Keep the label at least this far above the center, e.g. to clear a marker or glow. */
  minClearancePx?: number;
}) {
  const { camera, size } = useThree();
  const radius = kmToSceneUnits(planet.diameterInKm / 2);
  const anchorRef = useRef<Group>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const viewPos = useMemo(() => new Vector3(), []);
  const lastOffset = useRef(-1);

  useFrame(() => {
    const anchor = anchorRef.current;
    const label = labelRef.current;
    if (!anchor || !label) return;

    viewPos.setFromMatrixPosition(anchor.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    const depth = -viewPos.z;
    if (depth <= 0) return;

    // Projected radius of the body in CSS pixels (perspective camera).
    const radiusPx = (radius * camera.projectionMatrix.elements[5] * size.height) / (2 * depth);
    const offset = Math.ceil(Math.max(radiusPx, minClearancePx)) + LABEL_GAP_PX;
    if (offset === lastOffset.current) return;
    lastOffset.current = offset;
    label.style.transform = `translate(-50%, calc(-100% - ${offset}px))`;
  });

  return { anchorRef, labelRef };
}
