"use client";

import { memo, useRef, useCallback, type RefObject } from "react";
import { ThreeEvent } from "@react-three/fiber";
import { Sphere } from "@react-three/drei";
import { Group } from "three";
import { PlanetData } from "@/data/planet-types";
import { PlanetLabel } from "./planet-label";
import { usePlanetMovement } from "@/features/planet-rendering/application/usePlanetMovement";
import { useScenePlanetMaterial } from "@/features/planet-rendering/application/useScenePlanetMaterial";
import { PlanetRings } from "./planet-rings";
import { OrbitPath } from "./orbit-path";
import { PlanetHitTarget } from "./planet-hit-target";

import { PlanetMoons } from "@/features/moons/ui/planet-moons";
import { moonsOf, type MoonParent } from "@/features/moons/data/moon-data";
import { PLANET_BODY_MAP } from "@/utils/astronomy-calculations";
import { kmToSceneUnits } from "@/utils/physics-constants";

// Define the planet props
interface PlanetProps {
  planet: PlanetData;
  simulationTime: RefObject<number>;
  onClick: (planet: PlanetData) => void;
  showLabels: boolean;
  showOrbitPath?: boolean;
  isDateMode: boolean;
  /** The camera follows this planet: its moons get labels and orbit lines. */
  isFocused?: boolean;
  /** Labels are on and no info panel is open. */
  labelsEnabled?: boolean;
}

// Memoized: parent passes stable onClick via useSolarSystemController (useCallback).
export const Planet = memo(function Planet({
  planet,
  simulationTime,
  onClick,
  showLabels,
  showOrbitPath = true,
  isDateMode,
  isFocused = false,
  labelsEnabled = false,
}: PlanetProps) {
  const hasMoons = moonsOf(planet.name).length > 0;
  const surfaceRef = useRef<Group | null>(null);
  const orbitRef = useRef<Group | null>(null);
  const body = PLANET_BODY_MAP[planet.name];
  const radius = kmToSceneUnits(planet.diameterInKm / 2);
  const { material: planetMaterial, onBeforeRender } = useScenePlanetMaterial(planet, radius);
  usePlanetMovement(body, simulationTime, surfaceRef, orbitRef);

  // Handle planet click with proper event propagation
  const handlePlanetClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      onClick(planet);
    },
    [onClick, planet],
  );

  return (
    <>
      {showOrbitPath && (
        <OrbitPath
          body={body}
          simulationTime={simulationTime}
          isDateMode={isDateMode}
          bodyRef={orbitRef}
        />
      )}
      <group ref={orbitRef}>
        <group ref={surfaceRef}>
          <Sphere
            onBeforeRender={onBeforeRender}
            args={[radius, 32, 32]}
            onClick={handlePlanetClick}
          >
            <primitive object={planetMaterial} attach="material" />
          </Sphere>
          {planet.hasRings && (
            <PlanetRings planet={planet} radius={radius} />
          )}
        </group>

        {hasMoons && (
          <PlanetMoons
            parent={planet.name as MoonParent}
            simulationTime={simulationTime}
            showLabels={isFocused && labelsEnabled}
            showOrbits={isFocused && showOrbitPath}
          />
        )}

        <PlanetHitTarget planet={planet} onClick={onClick} />

        {showLabels && <PlanetLabel planet={planet} onClick={onClick} />}
      </group>
    </>
  );
});
