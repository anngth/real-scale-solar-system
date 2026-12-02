"use client";

import { memo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import type { Mesh } from "three";
import type { PlanetData } from "@/data/planet-types";
import { kmToSceneUnits } from "@/utils/physics-constants";
import { getViewDepth, pixelsPerSceneUnit } from "@/features/planet-rendering/domain/screen-scale";

/** Minimum on-screen diameter of the click target, in CSS pixels. */
const HIT_SIZE_PX = 18;

interface PlanetHitTargetProps {
  planet: PlanetData;
  onClick: (planet: PlanetData) => void;
}

/**
 * Invisible click target that never gets smaller than HIT_SIZE_PX on screen,
 * so true-scale planets stay clickable from afar. It draws nothing.
 */
export const PlanetHitTarget = memo(function PlanetHitTarget({
  planet,
  onClick,
}: PlanetHitTargetProps) {
  const { camera, size } = useThree();
  const radius = kmToSceneUnits(planet.diameterInKm / 2);
  const hitRef = useRef<Mesh>(null);

  useFrame(() => {
    const hit = hitRef.current;
    if (!hit) return;
    const depth = getViewDepth(hit, camera);
    if (depth <= 0) return;
    const pxPerUnit = pixelsPerSceneUnit(camera, size.height, depth);
    hit.scale.setScalar(Math.max(radius, HIT_SIZE_PX / 2 / pxPerUnit));
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onClick(planet);
  };

  return (
    <mesh ref={hitRef} onClick={handleClick}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
    </mesh>
  );
});
