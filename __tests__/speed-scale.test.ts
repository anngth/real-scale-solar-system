import { describe, expect, it } from "vitest";
import {
  FINE_SPEED_MAX,
  FINE_TRACK_SHARE,
  MAX_SPEED,
  MIN_SPEED,
  SPEED_SLIDER_STEPS,
  roundSpeed,
  sliderToSpeed,
  speedToSlider,
} from "@/features/simulation-control/domain/speed-scale";

describe("speed slider scale", () => {
  it("spans the full speed range", () => {
    expect(sliderToSpeed(0)).toBe(MIN_SPEED);
    expect(sliderToSpeed(SPEED_SLIDER_STEPS)).toBe(MAX_SPEED);
  });

  it("gives 1–100,000× 60% of the track", () => {
    expect(sliderToSpeed(SPEED_SLIDER_STEPS * FINE_TRACK_SHARE)).toBe(FINE_SPEED_MAX);
    expect(speedToSlider(FINE_SPEED_MAX) / SPEED_SLIDER_STEPS).toBeCloseTo(FINE_TRACK_SHARE);
    // 100,000× sits 60% of the way along the track.
    expect(sliderToSpeed(SPEED_SLIDER_STEPS * 0.6)).toBe(100_000);
  });

  it("changes speed by only a few percent per step below 100,000×", () => {
    const fineSteps = SPEED_SLIDER_STEPS * FINE_TRACK_SHARE;
    for (let position = 300; position < fineSteps; position++) {
      const ratio = sliderToSpeed(position + 1) / sliderToSpeed(position);
      expect(ratio).toBeLessThan(1.03);
    }
  });

  it("round-trips speeds to the same slider position", () => {
    for (const speed of [1, 7, 60, 3_600, 50_000, 86_400, 1_000_000]) {
      const position = speedToSlider(speed);
      expect(Math.abs(speedToSlider(sliderToSpeed(position)) - position)).toBeLessThanOrEqual(1);
    }
  });

  it("is monotonic", () => {
    let previous = 0;
    for (let position = 0; position <= SPEED_SLIDER_STEPS; position++) {
      const speed = sliderToSpeed(position);
      expect(speed).toBeGreaterThanOrEqual(previous);
      previous = speed;
    }
  });

  it("rounds to whole numbers below 100 and three significant figures above", () => {
    expect(roundSpeed(42.4)).toBe(42);
    expect(roundSpeed(47_312)).toBe(47_300);
    expect(roundSpeed(1_234_567)).toBe(1_230_000);
    expect(roundSpeed(0)).toBe(MIN_SPEED);
    expect(roundSpeed(Number.NaN)).toBe(MIN_SPEED);
    expect(roundSpeed(1e9)).toBe(MAX_SPEED);
  });
});
