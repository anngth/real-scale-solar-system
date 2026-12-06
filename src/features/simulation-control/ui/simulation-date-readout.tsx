"use client";

import { useEffect, useState, type RefObject } from "react";
import { MAX_SIMULATION_DATE, MIN_SIMULATION_DATE } from "@/utils/astronomy-calculations";
import { getSimulationLimit } from "@/features/simulation-control/domain/simulation-time";

/** How often the readout samples the simulation clock, which advances every frame. */
const REFRESH_MS = 250;

const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
});

const LIMIT_MESSAGES = {
  end: `Stopped at ${dateFormat.format(MAX_SIMULATION_DATE)}: end of the accurate date range`,
  start: `Stopped at ${dateFormat.format(MIN_SIMULATION_DATE)}: start of the accurate date range`,
};

type SimulationDateReadoutProps = {
  simulationTime: RefObject<number>;
  isPaused: boolean;
  isReversed: boolean;
  onResetToToday: () => void;
};

/**
 * Shows the simulated date in Speed Mode. The clock stops at either end of the accurate
 * date range; without this, a fast run that reaches one just looks like the planets
 * froze, so it says so and offers a way back.
 */
export function SimulationDateReadout({
  simulationTime,
  isPaused,
  isReversed,
  onResetToToday,
}: SimulationDateReadoutProps) {
  const [timestamp, setTimestamp] = useState(simulationTime.current);

  useEffect(() => {
    const id = window.setInterval(() => setTimestamp(simulationTime.current), REFRESH_MS);
    return () => window.clearInterval(id);
  }, [simulationTime]);

  const limit = getSimulationLimit(timestamp, isReversed);
  const status = isPaused ? " · Paused" : isReversed ? " · Reverse" : "";

  return (
    <div className="flex min-w-0 flex-1 items-center justify-between gap-2 text-[10px]">
      <span className={limit ? "text-yellow-400" : "text-gray-400"}>
        {limit ? LIMIT_MESSAGES[limit] : `Date: ${dateFormat.format(timestamp)}${status}`}
      </span>
      {limit && (
        <button
          type="button"
          onClick={() => {
            onResetToToday();
            setTimestamp(simulationTime.current);
          }}
          className="shrink-0 rounded bg-blue-600 px-2 py-0.5 text-white hover:bg-blue-500"
        >
          Back to today
        </button>
      )}
    </div>
  );
}
