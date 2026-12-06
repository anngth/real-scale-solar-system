"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { planetData, sunData } from "@/data/planet-data";
import { PlanetData } from "@/data/planet-types";
import { useSimulationSpeed } from "@/features/simulation-control/state/simulation-speed-context";
import { useSimulationMode } from "@/features/simulation-control/state/simulation-mode-context";
import { getTimeRate } from "@/features/simulation-control/domain/simulation-time";
import { buildShareUrl, parseShareParams } from "@/features/simulation-control/domain/share-link";

const BODIES: PlanetData[] = [sunData, ...planetData];

/** Keys typed into these elements, or Space pressed on them, are theirs. */
function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return target.closest("input, textarea, select, button, a, [role='button'], [role='switch'], [role='slider']") !== null;
}

export function useSolarSystemController() {
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetData | null>(null);
  const [focusedPlanet, setFocusedPlanet] = useState<PlanetData | null>(null);
  const [controlModalVisible, setControlModalVisible] = useState(true);
  const [showPlanetLabels, setShowPlanetLabels] = useState(true);
  const [showOrbitPath, setShowOrbitPath] = useState(true);
  // Off by default: belt regions add ~3.5k particles + ring geometry at startup.
  // Users can enable via the control panel when needed.
  const [showBeltRegions, setShowBeltRegions] = useState(false);

  const {
    simulationSpeed,
    setSimulationSpeed,
    isPaused,
    setIsPaused,
    isReversed,
    setIsReversed,
    modalAutoRotate,
    setModalAutoRotate,
  } = useSimulationSpeed();
  const { mode, setMode, toggleMode, selectedDate, setSelectedDate } =
    useSimulationMode();
  const simulationTime = useRef(selectedDate.getTime());

  const isDateMode = mode === "date";
  const isPlanetModalOpen = selectedPlanet !== null;
  const timeRate = getTimeRate(simulationSpeed, isPaused, isReversed);

  const handlePlanetClick = useCallback((planet: PlanetData) => {
    setSelectedPlanet(planet);
  }, []);

  const handleSunClick = useCallback(() => {
    setSelectedPlanet(sunData);
  }, []);

  const handleCloseInfo = useCallback(() => {
    setSelectedPlanet(null);
  }, []);

  const handleFocusPlanet = useCallback((planet: PlanetData) => {
    setFocusedPlanet(planet);
    setSelectedPlanet(null);
  }, []);

  const handleResetFocus = useCallback(() => {
    setFocusedPlanet(null);
  }, []);

  // Esc leaves follow mode, unless a modal is open or another control used the key.
  useEffect(() => {
    if (!focusedPlanet || selectedPlanet) return;
    const onKeyDown = (event: KeyboardEvent) => {
      // A panel or popover that already handled this Esc marks it with preventDefault.
      if (event.key === "Escape" && !event.defaultPrevented) setFocusedPlanet(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focusedPlanet, selectedPlanet]);

  const handleDateChange = useCallback((date: Date) => {
    const timestamp = date.getTime();
    if (!Number.isFinite(timestamp)) return;
    simulationTime.current = timestamp;
    setSelectedDate(date);
  }, [setSelectedDate]);

  // The clock stops at the end of the accurate date range; this restarts it from now.
  const handleResetToToday = useCallback(() => {
    handleDateChange(new Date());
  }, [handleDateChange]);

  const handleTogglePause = useCallback(() => setIsPaused((paused) => !paused), [setIsPaused]);
  const handleToggleReverse = useCallback(() => setIsReversed((reversed) => !reversed), [setIsReversed]);

  // Space pauses and resumes Speed Mode, unless a control has focus or a modal is open.
  useEffect(() => {
    if (isDateMode || selectedPlanet) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== " " || event.repeat || event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isInteractiveTarget(event.target)) return;
      event.preventDefault();
      setIsPaused((paused) => !paused);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDateMode, selectedPlanet, setIsPaused]);

  // Restore the view a share link describes, once, after hydration.
  useEffect(() => {
    const shared = parseShareParams(window.location.search);
    if (shared.time !== undefined) handleDateChange(new Date(shared.time));
    if (shared.mode === "date") setMode("date");
    if (shared.speed !== undefined) setSimulationSpeed(shared.speed);
    if (shared.isReversed) setIsReversed(true);
    if (shared.isPaused) setIsPaused(true);
    const body = BODIES.find((candidate) => candidate.name.toLowerCase() === shared.focus);
    if (body) setFocusedPlanet(body);
    // Only the link the page was opened with counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Link to the current view: simulated time, mode, focused body and clock settings. */
  const getShareUrl = useCallback(
    () =>
      buildShareUrl(window.location.href, {
        time: isDateMode ? selectedDate.getTime() : simulationTime.current,
        mode,
        focus: focusedPlanet ? focusedPlanet.name.toLowerCase() : null,
        speed: simulationSpeed,
        isReversed,
        isPaused,
      }),
    [isDateMode, selectedDate, mode, focusedPlanet, simulationSpeed, isReversed, isPaused],
  );

  const handleModeToggle = useCallback(() => {
    if (mode === "speed") {
      setSelectedDate(new Date(simulationTime.current));
    }
    toggleMode();
  }, [mode, setSelectedDate, toggleMode]);

  return useMemo(
    () => ({
      selectedPlanet,
      focusedPlanet,
      simulationTime,
      controlModalVisible,
      showPlanetLabels,
      showOrbitPath,
      showBeltRegions,
      simulationSpeed,
      isPaused,
      isReversed,
      timeRate,
      modalAutoRotate,
      mode,
      selectedDate,
      isDateMode,
      isPlanetModalOpen,
      handleTogglePause,
      handleToggleReverse,
      getShareUrl,
      setControlModalVisible,
      setShowPlanetLabels,
      setShowOrbitPath,
      setShowBeltRegions,
      setSimulationSpeed,
      setModalAutoRotate,
      handleDateChange,
      handleResetToToday,
      setFocusedPlanet,
      handlePlanetClick,
      handleSunClick,
      handleCloseInfo,
      handleFocusPlanet,
      handleResetFocus,
      handleModeToggle,
    }),
    [
      selectedPlanet,
      focusedPlanet,
      controlModalVisible,
      showPlanetLabels,
      showOrbitPath,
      showBeltRegions,
      simulationSpeed,
      isPaused,
      isReversed,
      timeRate,
      modalAutoRotate,
      mode,
      selectedDate,
      isDateMode,
      isPlanetModalOpen,
      handleTogglePause,
      handleToggleReverse,
      getShareUrl,
      setSimulationSpeed,
      setModalAutoRotate,
      handleDateChange,
      handleResetToToday,
      handlePlanetClick,
      handleSunClick,
      handleCloseInfo,
      handleFocusPlanet,
      handleResetFocus,
      handleModeToggle,
    ],
  );
}
