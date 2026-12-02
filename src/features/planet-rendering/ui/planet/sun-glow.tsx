"use client";

import { useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { AdditiveBlending, type Sprite } from "three";
import { sunData } from "@/data/planet-data";
import { kmToSceneUnits } from "@/utils/physics-constants";
import { getViewDepth, pixelsPerSceneUnit } from "@/features/planet-rendering/domain/screen-scale";
import { getScreenGlowTexture } from "./screen-glow-texture";

/** Minimum on-screen diameter of the glow, in CSS pixels. */
export const SUN_GLOW_MIN_PX = 56;
/** Glow diameter relative to the solar disk once the disk is large on screen. */
const SUN_GLOW_DISK_RATIO = 2.5;

/**
 * Screen-space glare around the Sun. The solar sphere stays true to scale;
 * this only stands in for its brightness, so the Sun is visible from afar.
 */
export function SunGlow({ onClick }: { onClick?: () => void }) {
  const { camera, size } = useThree();
  const radius = kmToSceneUnits(sunData.diameterInKm / 2);
  const glowRef = useRef<Sprite>(null);

  useFrame(() => {
    const glow = glowRef.current;
    if (!glow) return;
    const depth = getViewDepth(glow, camera);
    if (depth <= 0) return;
    const pxPerUnit = pixelsPerSceneUnit(camera, size.height, depth);
    const diameter = Math.max(SUN_GLOW_MIN_PX / pxPerUnit, 2 * radius * SUN_GLOW_DISK_RATIO);
    glow.scale.setScalar(diameter);
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onClick?.();
  };

  return (
    <sprite ref={glowRef} onClick={handleClick} renderOrder={1}>
      <spriteMaterial
        map={getScreenGlowTexture()}
        color="#FFC845"
        transparent
        opacity={0.9}
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </sprite>
  );
}
