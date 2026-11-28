"use client";

import { memo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { type Body } from "astronomy-engine";
import { BufferGeometry } from "three";
import { getOrbitColor } from "@/features/planet-rendering/domain/orbit-geometry";
import { createOsculatingOrbit } from "@/features/planet-rendering/domain/heliocentric-scene";
import { MILLISECONDS_PER_DAY } from "@/utils/physics-constants";

interface OrbitPathProps {
  body: Body;
  simulationTime: RefObject<number>;
  isDateMode: boolean;
}

const ORBIT_REFRESH_INTERVAL = 30 * MILLISECONDS_PER_DAY;

export const OrbitPath = memo(function OrbitPath({
  body,
  simulationTime,
  isDateMode,
}: OrbitPathProps) {
  const geometryRef = useRef<BufferGeometry>(null);
  const orbitEpoch = useRef<number | null>(null);

  useFrame(() => {
    const geometry = geometryRef.current;
    if (!geometry) return;

    const timestamp = simulationTime.current;
    const refreshOrbit = orbitEpoch.current === null || (isDateMode
      ? timestamp !== orbitEpoch.current
      : Math.abs(timestamp - orbitEpoch.current) >= ORBIT_REFRESH_INTERVAL);
    if (!refreshOrbit) return;

    geometry.setFromPoints(createOsculatingOrbit(body, new Date(timestamp)));
    geometry.computeBoundingSphere();
    orbitEpoch.current = timestamp;
  });

  return (
    <lineLoop renderOrder={-1}>
      <bufferGeometry ref={geometryRef} />
      <lineBasicMaterial
        color={getOrbitColor(body)}
        opacity={0.3}
        transparent
        depthWrite={false}
      />
    </lineLoop>
  );
});
