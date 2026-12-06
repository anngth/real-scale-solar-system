import { type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { advanceSimulationTime } from "@/features/simulation-control/domain/simulation-time";

/**
 * @param timeRate Simulated seconds per real second; negative runs backwards, 0 is paused.
 */
export function useSimulationClock(
  simulationTimeRef: RefObject<number>,
  isDateMode: boolean,
  timeRate: number,
) {
  // Advance once per frame, before the camera and all bodies read the same time.
  useFrame((_, delta) => {
    if (!isDateMode && timeRate !== 0) {
      simulationTimeRef.current = advanceSimulationTime(simulationTimeRef.current, delta, timeRate);
    }
  }, -2);
}
