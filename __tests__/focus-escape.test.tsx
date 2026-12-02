import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { planetData } from "@/data/planet-data";
import { SolarSystemProviders } from "@/features/solar-system/application/solar-system-providers";
import { useSolarSystemController } from "@/features/solar-system/application/useSolarSystemController";

const wrapper = ({ children }: { children: ReactNode }) => (
  <SolarSystemProviders>{children}</SolarSystemProviders>
);
const mars = planetData.find((planet) => planet.name === "Mars")!;

describe("Esc in follow mode", () => {
  it("returns to the overview", () => {
    const { result } = renderHook(useSolarSystemController, { wrapper });
    act(() => result.current.setFocusedPlanet(mars));
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(result.current.focusedPlanet).toBeNull();
  });

  it("is left alone when a panel already used the key", () => {
    const { result } = renderHook(useSolarSystemController, { wrapper });
    act(() => result.current.setFocusedPlanet(mars));
    const event = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    event.preventDefault();
    act(() => {
      window.dispatchEvent(event);
    });
    expect(result.current.focusedPlanet).toBe(mars);
  });
});
