import { describe, expect, it } from "vitest";
import {
  advanceSimulationTime,
  getSimulationLimit,
  getTimeRate,
} from "@/features/simulation-control/domain/simulation-time";
import { MAX_SIMULATION_DATE, MIN_SIMULATION_DATE } from "@/utils/astronomy-calculations";

describe("simulation time", () => {
  it("turns speed, pause and direction into a signed rate", () => {
    expect(getTimeRate(1000, false, false)).toBe(1000);
    expect(getTimeRate(1000, false, true)).toBe(-1000);
    expect(getTimeRate(1000, true, true)).toBe(0);
  });

  it("clamps to both ends of the accurate range", () => {
    expect(advanceSimulationTime(MAX_SIMULATION_DATE.getTime() - 1, 1, 1000)).toBe(MAX_SIMULATION_DATE.getTime());
    expect(advanceSimulationTime(MIN_SIMULATION_DATE.getTime() + 1, 1, -1000)).toBe(MIN_SIMULATION_DATE.getTime());
  });

  it("reports a limit only when time runs toward it", () => {
    expect(getSimulationLimit(MAX_SIMULATION_DATE.getTime(), false)).toBe("end");
    expect(getSimulationLimit(MAX_SIMULATION_DATE.getTime(), true)).toBeNull();
    expect(getSimulationLimit(MIN_SIMULATION_DATE.getTime(), true)).toBe("start");
    expect(getSimulationLimit(MIN_SIMULATION_DATE.getTime(), false)).toBeNull();
  });
});
