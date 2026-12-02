"use client";

import { memo, useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { type Body } from "astronomy-engine";
import { BufferAttribute, BufferGeometry, type Object3D } from "three";
import { getOrbitColor } from "@/features/planet-rendering/domain/orbit-geometry";
import {
  FOCUSED_ORBIT_POINTS_PER_SIDE,
  writeFocusedOrbit,
} from "@/features/planet-rendering/domain/heliocentric-scene";
import { MILLISECONDS_PER_DAY } from "@/utils/physics-constants";

interface OrbitPathProps {
  body: Body;
  simulationTime: RefObject<number>;
  isDateMode: boolean;
  /** The body's positioned group; used to tell when the camera is close to it. */
  bodyRef: RefObject<Object3D | null>;
}

const ORBIT_REFRESH_INTERVAL = 30 * MILLISECONDS_PER_DAY;
/**
 * Camera closer than this fraction of the body's distance from the Sun counts as close:
 * the line is rebuilt every frame so it stays through the body's centre as it moves.
 */
const CLOSE_VIEW_FRACTION = 0.02;

export const OrbitPath = memo(function OrbitPath({
  body,
  simulationTime,
  isDateMode,
  bodyRef,
}: OrbitPathProps) {
  const orbitEpoch = useRef<number | null>(null);
  // One buffer for the life of the line; it is rewritten in place on every refresh,
  // which happens each frame while the camera follows this body.
  const geometry = useMemo(() => {
    const line = new BufferGeometry();
    const positions = new Float32Array(FOCUSED_ORBIT_POINTS_PER_SIDE * 2 * 3);
    line.setAttribute("position", new BufferAttribute(positions, 3));
    return line;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ camera }) => {
    const timestamp = simulationTime.current;
    const bodyPosition = bodyRef.current?.position;
    const closeView = bodyPosition !== undefined
      && camera.position.distanceTo(bodyPosition) < bodyPosition.length() * CLOSE_VIEW_FRACTION;
    const refreshOrbit = orbitEpoch.current === null || (isDateMode || closeView
      ? timestamp !== orbitEpoch.current
      : Math.abs(timestamp - orbitEpoch.current) >= ORBIT_REFRESH_INTERVAL);
    if (!refreshOrbit) return;

    const position = geometry.getAttribute("position") as BufferAttribute;
    writeFocusedOrbit(body, new Date(timestamp), position.array as Float32Array);
    position.needsUpdate = true;
    geometry.computeBoundingSphere();
    orbitEpoch.current = timestamp;
  });

  return (
    <lineLoop renderOrder={-1} geometry={geometry}>
      <lineBasicMaterial
        color={getOrbitColor(body)}
        opacity={0.3}
        transparent
        depthWrite={false}
      />
    </lineLoop>
  );
});
