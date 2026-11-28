import { useRef, type ElementRef, type RefObject } from "react";
import { OrbitControls, Stars } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import { PlanetData } from "@/data/planet-types";
import { planetData } from "@/data/planet-data";
import { BeltRegions } from "@/features/belt-regions/ui/index";
import { Planet } from "@/features/planet-rendering/ui/planet/index";
import { Sun } from "@/features/planet-rendering/ui/planet/sun";
import type { SimulationMode } from "@/features/simulation-control/state/simulation-mode-context";
import { getScenePosition } from "@/features/planet-rendering/domain/heliocentric-scene";
import { useSimulationClock } from "@/features/solar-system/application/useSimulationClock";
import { PLANET_BODY_MAP } from "@/utils/astronomy-calculations";
import { kmToSceneUnits } from "@/utils/physics-constants";

type SceneContentProps = {
  isMobile: boolean;
  onCameraInteraction: (active: boolean) => void;
  simulationSpeed: number;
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
  simulationSpeed,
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
  const lastFocus = useRef<PlanetData | null>(null);
  const lastFocusTime = useRef<number | null>(null);
  const focusRadius = focusedPlanet ? kmToSceneUnits(focusedPlanet.diameterInKm / 2) : 0;

  useSimulationClock(simulationTime, isDateMode, simulationSpeed);

  useFrame(({ camera }) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const focusChanged = lastFocus.current !== focusedPlanet;
    lastFocus.current = focusedPlanet;
    if (!focusedPlanet) {
      if (focusChanged) controls.reset();
      return;
    }

    const timestamp = simulationTime.current;
    if (!focusChanged && lastFocusTime.current === timestamp) return;
    lastFocusTime.current = timestamp;
    const center = focusedPlanet.name === "Sun"
      ? new Vector3()
      : getScenePosition(PLANET_BODY_MAP[focusedPlanet.name], new Date(timestamp));

    if (focusChanged) {
      const direction = camera.position.clone().sub(controls.target).normalize();
      camera.position.copy(center).addScaledVector(direction, focusRadius * 8);
    } else {
      camera.position.add(center.clone().sub(controls.target));
    }
    controls.target.copy(center);
    if (focusChanged) controls.update();
  });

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
        minDistance={focusedPlanet ? focusRadius * 1.35 : 6}
        maxDistance={60000}
        zoomSpeed={1.2}
        enableDamping
        dampingFactor={0.05}
      />
    </>
  );
}
