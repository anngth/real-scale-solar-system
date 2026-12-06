"use client";

import { useEffect, useState, type RefObject } from "react";
import { ArrowLeftRight } from "lucide-react";
import {
  MEASURABLE_BODIES,
  formatAu,
  formatKm,
  formatLightTime,
  measureDistance,
  type MeasurableBody,
} from "@/features/distance/domain/distance";

/** How often the readout samples the simulation clock, which advances every frame. */
const REFRESH_MS = 250;

const selectClass =
  "min-w-0 flex-1 rounded border border-gray-600 bg-gray-800 px-1.5 py-0.5 text-xs text-white focus:border-blue-500 focus:outline-none";

type DistanceReadoutProps = {
  simulationTime: RefObject<number>;
};

/** Distance between the centres of two chosen bodies at the simulated time. */
export function DistanceReadout({ simulationTime }: DistanceReadoutProps) {
  const [from, setFrom] = useState<MeasurableBody>("Earth");
  const [to, setTo] = useState<MeasurableBody>("Mars");
  const [timestamp, setTimestamp] = useState(simulationTime.current);

  useEffect(() => {
    const id = window.setInterval(() => setTimestamp(simulationTime.current), REFRESH_MS);
    return () => window.clearInterval(id);
  }, [simulationTime]);

  const distance = measureDistance(from, to, new Date(timestamp));

  return (
    <div className="space-y-1 border-t border-white/10 pt-2" role="group" aria-label="Distance">
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-gray-300">Distance</span>
        <select
          aria-label="Measure from"
          value={from}
          onChange={(event) => setFrom(event.target.value as MeasurableBody)}
          className={selectClass}
        >
          {MEASURABLE_BODIES.map((body) => (
            <option key={body} value={body}>{body}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setFrom(to);
            setTo(from);
          }}
          aria-label="Swap bodies"
          title="Swap"
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-gray-300 hover:bg-gray-700 hover:text-white"
        >
          <ArrowLeftRight size={12} />
        </button>
        <select
          aria-label="Measure to"
          value={to}
          onChange={(event) => setTo(event.target.value as MeasurableBody)}
          className={selectClass}
        >
          {MEASURABLE_BODIES.map((body) => (
            <option key={body} value={body}>{body}</option>
          ))}
        </select>
      </div>
      <p className="flex justify-between gap-2 text-[10px] text-gray-400" aria-live="off">
        <span className="text-gray-200">{formatKm(distance.km)}</span>
        <span>{formatAu(distance.au)}</span>
        <span title="Time light takes to cross this distance">Light: {formatLightTime(distance.lightSeconds)}</span>
      </p>
    </div>
  );
}
