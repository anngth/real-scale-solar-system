import { lazy, Suspense } from "react";
import { PlanetData } from "@/data/planet-types";
import { ControlModal } from "@/features/planet-modal/ui/control";
import { ModeToggleButton } from "@/features/simulation-control/ui/mode-toggle-button";
import { GitHubButton } from "@/components/button/github-button";
import { MemoryMonitor } from "@/components/debug/memory-monitor";
import type { SimulationMode } from "@/features/simulation-control/state/simulation-mode-context";

const DatePicker = lazy(() =>
  import("@/features/date-mode/ui/date-picker").then((module) => ({
    default: module.DatePicker,
  })),
);

const ModalOverlay = lazy(() =>
  import("@/features/planet-modal/ui/modal-overlay").then((module) => ({
    default: module.ModalOverlay,
  })),
);

type SolarSystemOverlaysProps = {
  selectedPlanet: PlanetData | null;
  mode: SimulationMode;
  isDateMode: boolean;
  selectedDate: Date;
  onCloseInfo: () => void;
  onFocusPlanet: (planet: PlanetData) => void;
  focusedPlanet: PlanetData | null;
  onResetFocus: () => void;
  onModeToggle: () => void;
  onDateChange: (date: Date) => void;
  simulationSpeed: number;
  onSpeedChange: (speed: number) => void;
  controlModalVisible: boolean;
  onToggleControlModalVisibility: (visible: boolean) => void;
  showPlanetLabels: boolean;
  onTogglePlanetLabels: (show: boolean) => void;
  showOrbitPath: boolean;
  onToggleOrbitPath: (show: boolean) => void;
  showBeltRegions: boolean;
  onToggleBeltRegions: (show: boolean) => void;
  modalAutoRotate: boolean;
  onToggleModalAutoRotate: (autoRotate: boolean) => void;
};

export function SolarSystemOverlays({
  selectedPlanet,
  mode,
  isDateMode,
  selectedDate,
  onCloseInfo,
  onFocusPlanet,
  focusedPlanet,
  onResetFocus,
  onModeToggle,
  onDateChange,
  simulationSpeed,
  onSpeedChange,
  controlModalVisible,
  onToggleControlModalVisibility,
  showPlanetLabels,
  onTogglePlanetLabels,
  showOrbitPath,
  onToggleOrbitPath,
  showBeltRegions,
  onToggleBeltRegions,
  modalAutoRotate,
  onToggleModalAutoRotate,
}: SolarSystemOverlaysProps) {
  return (
    <>
      {selectedPlanet && (
        <Suspense fallback={null}>
          <ModalOverlay
            planet={selectedPlanet}
            onClose={onCloseInfo}
            onFocusPlanet={onFocusPlanet}
          />
        </Suspense>
      )}

      {!selectedPlanet && (
        <div className="absolute top-4 left-4 z-buttons flex items-center gap-2">
          <ModeToggleButton mode={mode} onToggle={onModeToggle} />
          {focusedPlanet && (
            <button
              type="button"
              onClick={onResetFocus}
              className="rounded-md bg-black/80 px-3 py-2 text-sm text-white hover:bg-gray-800"
            >
              System overview
            </button>
          )}
        </div>
      )}

      {isDateMode && !selectedPlanet && (
        <div
          className="absolute top-16 left-4 z-controls animate-in fade-in duration-500"
          style={{ animation: "fadeIn 500ms ease-in-out" }}
        >
          <Suspense fallback={<span role="status" className="text-sm text-white">Loading date controls…</span>}>
            <DatePicker selectedDate={selectedDate} onDateChange={onDateChange} />
          </Suspense>
        </div>
      )}

      <ControlModal
        simulationSpeed={simulationSpeed}
        onSpeedChange={onSpeedChange}
        isVisible={controlModalVisible}
        onToggleVisibility={onToggleControlModalVisibility}
        showPlanetLabels={showPlanetLabels}
        onTogglePlanetLabels={onTogglePlanetLabels}
        showOrbitPath={showOrbitPath}
        onToggleOrbitPath={onToggleOrbitPath}
        showBeltRegions={showBeltRegions}
        onToggleBeltRegions={onToggleBeltRegions}
        disabled={isDateMode}
        modalAutoRotate={modalAutoRotate}
        onToggleModalAutoRotate={onToggleModalAutoRotate}
        isPlanetModalOpen={selectedPlanet !== null}
      />

      {!selectedPlanet && (
        <div className="absolute bottom-4 left-4 hidden rounded-md bg-black/80 p-2 text-xs text-white sm:block">
          <div className="flex flex-col space-y-1">
            <p>• Click objects for info</p>
          </div>
        </div>
      )}

      {!selectedPlanet && <GitHubButton />}
      {process.env.NODE_ENV === "development" && <MemoryMonitor />}
    </>
  );
}
