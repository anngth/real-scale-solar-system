import { type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { MAX_SIMULATION_DATE } from "@/utils/astronomy-calculations";

export function useSimulationClock(
  simulationTimeRef: RefObject<number>,
  isDateMode: boolean,
  simulationSpeed: number,
) {
  // Advance once per frame, before the camera and all bodies read the same time.
  useFrame((_, delta) => {
    if (!isDateMode) {
      simulationTimeRef.current = Math.min(
        simulationTimeRef.current + delta * simulationSpeed * 1000,
        MAX_SIMULATION_DATE.getTime(),
      );
    }
  }, -2);
}
