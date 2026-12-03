import { act, renderHook } from "@testing-library/react";
import { useFrame, type RootState } from "@react-three/fiber";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSimulationClock } from "@/features/solar-system/application/useSimulationClock";
import { useSolarSystemController } from "@/features/solar-system/application/useSolarSystemController";
import { SolarSystemProviders } from "@/features/solar-system/application/solar-system-providers";
import { MAX_SIMULATION_DATE } from "@/utils/astronomy-calculations";

vi.mock("@react-three/fiber", () => ({ useFrame: vi.fn() }));

function renderSimulation() {
  return renderHook(() => {
    const controller = useSolarSystemController();
    useSimulationClock(
      controller.simulationTime,
      controller.isDateMode,
      controller.simulationSpeed,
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
