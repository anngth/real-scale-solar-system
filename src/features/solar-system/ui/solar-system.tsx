"use client";

import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { SolarSystemProviders } from "@/features/solar-system/application/solar-system-providers";
import { useSolarSystemController } from "@/features/solar-system/application/useSolarSystemController";
import { SceneContent } from "@/features/solar-system/ui/scene-content";
import { SolarSystemOverlays } from "@/features/solar-system/ui/overlays";
import { useIsMobile } from "@/hooks/useIsMobile";
import { BASE_NEAR_PLANE } from "@/features/solar-system/application/useCameraNavigation";
import { OVERVIEW_CAMERA_POSITION } from "@/features/solar-system/domain/camera-flight";

function SolarSystemContent() {
  const controller = useSolarSystemController();
  const isMobile = useIsMobile();
  const [movingCamera, setMovingCamera] = useState(false);
  const isPlanetModalOpen = controller.selectedPlanet !== null;

  return (
    <div className="w-full h-screen relative bg-gradient-to-b from-black via-gray-900 to-black overflow-hidden">
      <Canvas
        camera={{ position: OVERVIEW_CAMERA_POSITION, fov: 60, near: BASE_NEAR_PLANE, far: 120000 }}
        gl={{ logarithmicDepthBuffer: true }}
        dpr={isMobile && movingCamera ? 1 : [1, isMobile ? 1.5 : 2]}
        frameloop={isPlanetModalOpen ? "never" : "always"}
      >
        <SceneContent
          isMobile={isMobile}
          onCameraInteraction={setMovingCamera}
          timeRate={controller.timeRate}
          simulationMode={controller.mode}
          simulationTime={controller.simulationTime}
          onSunClick={controller.handleSunClick}
          onPlanetClick={controller.handlePlanetClick}
          selectedPlanet={controller.selectedPlanet}
          focusedPlanet={controller.focusedPlanet}
          showPlanetLabels={controller.showPlanetLabels}
          showOrbitPath={controller.showOrbitPath}
          showBeltRegions={controller.showBeltRegions}
        />
      </Canvas>

      <SolarSystemOverlays
        selectedPlanet={controller.selectedPlanet}
        mode={controller.mode}
        isDateMode={controller.isDateMode}
        selectedDate={controller.selectedDate}
        onCloseInfo={controller.handleCloseInfo}
        onFocusPlanet={controller.handleFocusPlanet}
        focusedPlanet={controller.focusedPlanet}
        onResetFocus={controller.handleResetFocus}
        onFlyTo={controller.setFocusedPlanet}
        onModeToggle={controller.handleModeToggle}
        onDateChange={controller.handleDateChange}
        simulationTime={controller.simulationTime}
        onResetToToday={controller.handleResetToToday}
        isPaused={controller.isPaused}
        isReversed={controller.isReversed}
        onTogglePause={controller.handleTogglePause}
        onToggleReverse={controller.handleToggleReverse}
        getShareUrl={controller.getShareUrl}
        simulationSpeed={controller.simulationSpeed}
        onSpeedChange={controller.setSimulationSpeed}
        controlModalVisible={controller.controlModalVisible}
        onToggleControlModalVisibility={controller.setControlModalVisible}
        showPlanetLabels={controller.showPlanetLabels}
        onTogglePlanetLabels={controller.setShowPlanetLabels}
        showOrbitPath={controller.showOrbitPath}
        onToggleOrbitPath={controller.setShowOrbitPath}
        showBeltRegions={controller.showBeltRegions}
        onToggleBeltRegions={controller.setShowBeltRegions}
        modalAutoRotate={controller.modalAutoRotate}
        onToggleModalAutoRotate={controller.setModalAutoRotate}
      />
    </div>
  );
}

export default function SolarSystem() {
  return (
    <SolarSystemProviders>
      <SolarSystemContent />
    </SolarSystemProviders>
  );
}
