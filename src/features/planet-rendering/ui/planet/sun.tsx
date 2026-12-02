"use client";

import { useRef, type RefObject } from "react";
import { type ThreeEvent } from "@react-three/fiber";
import { Sphere } from "@react-three/drei";
import { Body } from "astronomy-engine";
import { type Group } from "three";
import { sunData } from "@/data/planet-data";
import { usePlanetMovement } from "@/features/planet-rendering/application/usePlanetMovement";
import { useScenePlanetMaterial } from "@/features/planet-rendering/application/useScenePlanetMaterial";
import { kmToSceneUnits } from "@/utils/physics-constants";
import { PlanetLabel } from "./planet-label";
import { SunGlow } from "./sun-glow";

interface SunProps {
  onClick?: () => void;
  simulationTime: RefObject<number>;
  showLabel: boolean;
}

export function Sun({ onClick, simulationTime, showLabel }: SunProps) {
  const surfaceRef = useRef<Group>(null);
  const radius = kmToSceneUnits(sunData.diameterInKm / 2);
  const { material, onBeforeRender } = useScenePlanetMaterial(sunData, radius);
  usePlanetMovement(Body.Sun, simulationTime, surfaceRef);

  const handleClick = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onClick?.();
  };

  return (
    <>
      <group ref={surfaceRef} onClick={handleClick}>
        <Sphere onBeforeRender={onBeforeRender} args={[radius, 64, 64]}>
          <primitive object={material} attach="material" />
        </Sphere>
        <SunGlow onClick={onClick} />
      </group>
      {showLabel && onClick && <PlanetLabel planet={sunData} onClick={onClick} />}
      <pointLight position={[0, 0, 0]} intensity={1.5} distance={3000} decay={1} />
    </>
  );
}
