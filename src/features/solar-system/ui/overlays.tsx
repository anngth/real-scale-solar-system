import { lazy, Suspense, type RefObject } from "react";
import { PlanetData } from "@/data/planet-types";
import { ControlModal } from "@/features/planet-modal/ui/control";
import { ModeToggleButton } from "@/features/simulation-control/ui/mode-toggle-button";
import { GitHubButton } from "@/components/button/github-button";
import { MemoryMonitor } from "@/components/debug/memory-monitor";
import { PlanetPicker } from "@/features/solar-system/ui/planet-picker";
import { SimulationDateReadout } from "@/features/simulation-control/ui/simulation-date-readout";
import { ClockButtons, ShareLinkButton } from "@/features/simulation-control/ui/time-controls";
import { DistanceReadout } from "@/features/distance/ui/distance-readout";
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
  onFlyTo: (planet: PlanetData) => void;
  onModeToggle: () => void;
  onDateChange: (date: Date) => void;
  simulationTime: RefObject<number>;
  onResetToToday: () => void;
  isPaused: boolean;
  isReversed: boolean;
  onTogglePause: () => void;
  onToggleReverse: () => void;
  getShareUrl: () => string;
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
  onFlyTo,
  onModeToggle,
  onDateChange,
  simulationTime,
  onResetToToday,
  isPaused,
  isReversed,
  onTogglePause,
  onToggleReverse,
  getShareUrl,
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
        </div>
      )}

      {!selectedPlanet && (
        <PlanetPicker focusedPlanet={focusedPlanet} onSelect={onFlyTo} onOverview={onResetFocus} />
      )}

      {isDateMode && !selectedPlanet && (
        <div
          className="absolute top-28 left-4 z-controls lg:top-16 animate-in fade-in duration-500"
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
      >
        <div className="flex items-center gap-2">
          {isDateMode ? (
            <div className="flex-1" />
          ) : (
            <>
              <ClockButtons
                isPaused={isPaused}
                isReversed={isReversed}
                onTogglePause={onTogglePause}
                onToggleReverse={onToggleReverse}
              />
              <SimulationDateReadout
                simulationTime={simulationTime}
                isPaused={isPaused}
                isReversed={isReversed}
                onResetToToday={onResetToToday}
              />
            </>
          )}
          <ShareLinkButton getShareUrl={getShareUrl} />
        </div>
        <DistanceReadout simulationTime={simulationTime} />
      </ControlModal>

      {!selectedPlanet && (
        <div className="absolute bottom-4 left-4 hidden rounded-md bg-black/80 p-2 text-xs text-white sm:block">
          <div className="flex flex-col space-y-1">
            <p>• Click objects for info</p>
            <p>• Pick a name above to fly there · Esc to return</p>
            <p>• Space to pause or resume</p>
          </div>
        </div>
      )}

      {!selectedPlanet && <GitHubButton />}
      {process.env.NODE_ENV === "development" && <MemoryMonitor />}
    </>
  );
}
