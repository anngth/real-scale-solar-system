import { act, fireEvent, renderHook } from "@testing-library/react";
import { useFrame, type RootState } from "@react-three/fiber";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSimulationClock } from "@/features/solar-system/application/useSimulationClock";
import { useSolarSystemController } from "@/features/solar-system/application/useSolarSystemController";
import { SolarSystemProviders } from "@/features/solar-system/application/solar-system-providers";
import { MAX_SIMULATION_DATE, MIN_SIMULATION_DATE } from "@/utils/astronomy-calculations";

vi.mock("@react-three/fiber", () => ({ useFrame: vi.fn() }));

function renderSimulation() {
  return renderHook(() => {
    const controller = useSolarSystemController();
    useSimulationClock(
      controller.simulationTime,
      controller.isDateMode,
      controller.timeRate,
    );
    return controller;
  }, { wrapper: SolarSystemProviders });
}

function advanceFrame(delta: number) {
  vi.mocked(useFrame).mock.lastCall![0]({} as RootState, delta);
}

describe("Shared simulation clock", () => {
  beforeEach(() => vi.clearAllMocks());

  it("preserves the displayed instant when switching modes and changing speed", () => {
    const { result } = renderSimulation();
    const startingTime = result.current.simulationTime.current;

    advanceFrame(0.5);
    expect(result.current.simulationTime.current).toBe(startingTime + 25_000_000);
    act(() => result.current.handleModeToggle());
    expect(result.current.selectedDate.getTime()).toBe(startingTime + 25_000_000);

    const target = new Date("2026-11-29T05:00:00.000Z");
    act(() => result.current.handleDateChange(target));
    advanceFrame(1);
    expect(result.current.simulationTime.current).toBe(target.getTime());

    act(() => result.current.handleModeToggle());
    expect(result.current.simulationTime.current).toBe(target.getTime());
    act(() => result.current.setSimulationSpeed(1000));
    expect(result.current.simulationTime.current).toBe(target.getTime());
    advanceFrame(0.5);
    expect(result.current.simulationTime.current).toBe(target.getTime() + 500_000);
  });

  it("keeps the simulation inside the supported date range", () => {
    const { result } = renderSimulation();
    act(() => result.current.handleDateChange(new Date(MAX_SIMULATION_DATE.getTime() - 500)));
    advanceFrame(1);
    expect(result.current.simulationTime.current).toBe(MAX_SIMULATION_DATE.getTime());
  });
});

describe("Reset to today", () => {
  beforeEach(() => vi.clearAllMocks());

  it("restarts a clock stopped at the end of the range", () => {
    const { result } = renderSimulation();
    act(() => result.current.handleDateChange(MAX_SIMULATION_DATE));
    advanceFrame(1);
    expect(result.current.simulationTime.current).toBe(MAX_SIMULATION_DATE.getTime());

    const before = Date.now();
    act(() => result.current.handleResetToToday());
    const reset = result.current.simulationTime.current;
    expect(reset).toBeGreaterThanOrEqual(before);
    advanceFrame(1);
    expect(result.current.simulationTime.current).toBeGreaterThan(reset);
  });
});

describe("Pause and reverse", () => {
  beforeEach(() => vi.clearAllMocks());

  it("stops the clock while paused and resumes from the same instant", () => {
    const { result } = renderSimulation();
    const start = result.current.simulationTime.current;
    act(() => result.current.handleTogglePause());
    advanceFrame(1);
    expect(result.current.simulationTime.current).toBe(start);

    act(() => result.current.handleTogglePause());
    advanceFrame(1);
    expect(result.current.simulationTime.current).toBe(start + 50_000_000);
  });

  it("runs backwards and stops at the start of the range", () => {
    const { result } = renderSimulation();
    const start = result.current.simulationTime.current;
    act(() => result.current.handleToggleReverse());
    advanceFrame(1);
    expect(result.current.simulationTime.current).toBe(start - 50_000_000);

    act(() => result.current.handleDateChange(new Date(MIN_SIMULATION_DATE.getTime() + 500)));
    advanceFrame(1);
    expect(result.current.simulationTime.current).toBe(MIN_SIMULATION_DATE.getTime());
  });

  it("leaves the end of the range when reversed", () => {
    const { result } = renderSimulation();
    act(() => result.current.handleDateChange(MAX_SIMULATION_DATE));
    act(() => result.current.handleToggleReverse());
    advanceFrame(1);
    expect(result.current.simulationTime.current).toBeLessThan(MAX_SIMULATION_DATE.getTime());
  });

  it("toggles pause with Space, but not while a control has focus", () => {
    const { result } = renderSimulation();
    fireEvent.keyDown(window, { key: " " });
    expect(result.current.isPaused).toBe(true);

    const button = document.createElement("button");
    document.body.appendChild(button);
    fireEvent.keyDown(button, { key: " " });
    expect(result.current.isPaused).toBe(true);
    button.remove();

    fireEvent.keyDown(window, { key: " " });
    expect(result.current.isPaused).toBe(false);
  });
});

describe("Share link", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("restores the date, focus and clock settings from the page URL", () => {
    window.history.replaceState(
      null,
      "",
      "/?t=2100-06-01T00:00:00.000Z&focus=mars&speed=2000&reverse=1&paused=1",
    );
    const { result } = renderSimulation();
    expect(result.current.simulationTime.current).toBe(Date.parse("2100-06-01T00:00:00.000Z"));
    expect(result.current.focusedPlanet?.name).toBe("Mars");
    expect(result.current.simulationSpeed).toBe(2000);
    expect(result.current.isReversed).toBe(true);
    expect(result.current.isPaused).toBe(true);
    expect(result.current.mode).toBe("speed");
  });

  it("builds a link that round-trips the current view", () => {
    const { result } = renderSimulation();
    act(() => result.current.handleDateChange(new Date("2050-01-02T03:04:05.000Z")));
    act(() => result.current.handleToggleReverse());
    const url = new URL(result.current.getShareUrl());
    expect(url.searchParams.get("t")).toBe("2050-01-02T03:04:05.000Z");
    expect(url.searchParams.get("reverse")).toBe("1");
    expect(url.searchParams.get("speed")).toBe(String(result.current.simulationSpeed));
    expect(url.searchParams.has("focus")).toBe(false);
  });
});
