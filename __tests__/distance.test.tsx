import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import * as Astronomy from "astronomy-engine";
import {
  MEASURABLE_BODIES,
  formatAu,
  formatKm,
  formatLightTime,
  measureDistance,
} from "@/features/distance/domain/distance";
import { DistanceReadout } from "@/features/distance/ui/distance-readout";
import { getMoonOffsets } from "@/features/moons/domain/moon-positions";
import { getScenePosition } from "@/features/planet-rendering/domain/heliocentric-scene";
import { AU_IN_KM, AU_TO_SCENE_UNITS } from "@/utils/physics-constants";

const DATE = new Date("2026-12-06T00:00:00Z");

describe("measureDistance", () => {
  it("matches Astronomy Engine's Earth–Sun distance and light time", () => {
    const { au, km, lightSeconds } = measureDistance("Earth", "Sun", DATE);
    expect(au).toBeCloseTo(Astronomy.HelioDistance(Astronomy.Body.Earth, DATE), 10);
    expect(km).toBeCloseTo(au * AU_IN_KM, 3);
    // Early December: about 0.985 AU, a little over 8 minutes of light time.
    expect(lightSeconds).toBeGreaterThan(480);
    expect(lightSeconds).toBeLessThan(500);
  });

  it("is symmetric and zero for the same body", () => {
    expect(measureDistance("Mars", "Neptune", DATE).km).toBeCloseTo(measureDistance("Neptune", "Mars", DATE).km, 3);
    expect(measureDistance("Io", "Io", DATE).km).toBe(0);
  });

  it("agrees with the moon positions drawn in the scene", () => {
    const sceneToKm = (units: number) => (units / AU_TO_SCENE_UNITS) * AU_IN_KM;
    const earthMoon = measureDistance("Earth", "Moon", DATE).km;
    expect(earthMoon).toBeCloseTo(sceneToKm(getMoonOffsets("Earth", DATE).Moon.length()), -1);

    const jupiterCallisto = measureDistance("Jupiter", "Callisto", DATE).km;
    expect(jupiterCallisto).toBeCloseTo(sceneToKm(getMoonOffsets("Jupiter", DATE).Callisto.length()), -1);

    const earthMars = measureDistance("Earth", "Mars", DATE).km;
    const scene = getScenePosition(Astronomy.Body.Earth, DATE).distanceTo(getScenePosition(Astronomy.Body.Mars, DATE));
    expect(Math.abs(earthMars - sceneToKm(scene)) / earthMars).toBeLessThan(1e-6);
  });

  it("measures every listed body", () => {
    for (const body of MEASURABLE_BODIES) {
      expect(Number.isFinite(measureDistance("Sun", body, DATE).km)).toBe(true);
    }
  });
});

describe("distance formatting", () => {
  it("formats kilometres by magnitude", () => {
    expect(formatKm(384_400)).toBe("384,400 km");
    expect(formatKm(225_300_000)).toBe("225.3 million km");
    expect(formatKm(4_350_000_000)).toBe("4.35 billion km");
  });

  it("formats AU with four significant figures", () => {
    expect(formatAu(0.0025696)).toBe("0.002570 AU");
    expect(formatAu(30.0689)).toBe("30.07 AU");
    expect(formatAu(0)).toBe("0 AU");
  });

  it("formats light time in seconds, minutes or hours", () => {
    expect(formatLightTime(1.282)).toBe("1.28 s");
    expect(formatLightTime(499)).toBe("8 min 19 s");
    expect(formatLightTime(4.17 * 3600)).toBe("4 h 10 min");
  });
});

describe("DistanceReadout", () => {
  it("shows Earth to Mars by default and updates when the bodies change", () => {
    const time = { current: DATE.getTime() };
    render(<DistanceReadout simulationTime={time} />);
    const earthMars = measureDistance("Earth", "Mars", DATE);
    expect(screen.getByText(formatKm(earthMars.km))).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Measure to"), { target: { value: "Moon" } });
    expect(screen.getByText(formatKm(measureDistance("Earth", "Moon", DATE).km))).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Swap bodies" }));
    expect(screen.getByLabelText("Measure from")).toHaveValue("Moon");
    expect(screen.getByLabelText("Measure to")).toHaveValue("Earth");
  });
});
