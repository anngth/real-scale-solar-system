import { useRef, type ElementRef, type RefObject } from "react";
import { OrbitControls, Stars } from "@react-three/drei";
import { PlanetData } from "@/data/planet-types";
import { planetData, sunData } from "@/data/planet-data";
import { BeltRegions } from "@/features/belt-regions/ui/index";
import { Planet } from "@/features/planet-rendering/ui/planet/index";
import { Sun } from "@/features/planet-rendering/ui/planet/sun";
import type { SimulationMode } from "@/features/simulation-control/state/simulation-mode-context";
import { useSimulationClock } from "@/features/solar-system/application/useSimulationClock";
import {
  bodyRadius,
  useCameraNavigation,
} from "@/features/solar-system/application/useCameraNavigation";
import { MIN_SURFACE_DISTANCE_RADII } from "@/features/solar-system/domain/camera-flight";

type SceneContentProps = {
  isMobile: boolean;
  onCameraInteraction: (active: boolean) => void;
  /** Simulated seconds per real second; negative runs backwards, 0 is paused. */
  timeRate: number;
  simulationMode: SimulationMode;
  simulationTime: RefObject<number>;
  onSunClick: () => void;
  onPlanetClick: (planet: PlanetData) => void;
  selectedPlanet: PlanetData | null;
  focusedPlanet: PlanetData | null;
  showPlanetLabels: boolean;
  showOrbitPath: boolean;
  showBeltRegions: boolean;
};

export function SceneContent({
  isMobile,
  onCameraInteraction,
  timeRate,
  simulationMode,
  simulationTime,
  onSunClick,
  onPlanetClick,
  selectedPlanet,
  focusedPlanet,
  showPlanetLabels,
  showOrbitPath,
  showBeltRegions,
}: SceneContentProps) {
  const starCount = isMobile ? 1500 : 3000;
  const isDateMode = simulationMode === "date";
  const controlsRef = useRef<ElementRef<typeof OrbitControls>>(null);
  const focusRadius = focusedPlanet ? bodyRadius(focusedPlanet) : bodyRadius(sunData);

  useSimulationClock(simulationTime, isDateMode, timeRate);
  useCameraNavigation(controlsRef, focusedPlanet, simulationTime);

  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[0, 10, 5]} intensity={1.5} />
      <directionalLight position={[0, -10, -5]} intensity={0.8} />
      <Sun
        onClick={onSunClick}
        simulationTime={simulationTime}
        showLabel={showPlanetLabels && !selectedPlanet && focusedPlanet?.name !== "Sun"}
      />
      {planetData.map((planet) => (
        <Planet
          key={planet.name}
          planet={planet}
          simulationTime={simulationTime}
          isDateMode={isDateMode}
          onClick={onPlanetClick}
          showLabels={showPlanetLabels && !selectedPlanet && focusedPlanet !== planet}
          showOrbitPath={showOrbitPath}
          isFocused={focusedPlanet?.name === planet.name}
          labelsEnabled={showPlanetLabels && !selectedPlanet}
        />
      ))}
      <BeltRegions visible={showBeltRegions} />
      <Stars
        radius={60000}
        depth={2000}
        count={starCount}
        factor={4}
        saturation={1}
        fade
        speed={1}
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        onStart={isMobile ? () => onCameraInteraction(true) : undefined}
        onEnd={() => onCameraInteraction(false)}
        enableZoom
        enableRotate
        enablePan={!focusedPlanet}
        minDistance={focusRadius * MIN_SURFACE_DISTANCE_RADII}
        maxDistance={60000}
        // Pinch and drag-dolly only; the mouse wheel is handled by useCameraNavigation.
        zoomSpeed={1.2}
        enableDamping
        dampingFactor={0.05}
      />
    </>
  );
}
