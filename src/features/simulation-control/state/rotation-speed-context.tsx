"use client";

import {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
} from "react";
import type { ReactNode, Dispatch, SetStateAction } from "react";
import { clampSpeed } from "@/features/simulation-control/domain/speed-scale";

interface SimulationSpeedContextType {
  simulationSpeed: number;
  setSimulationSpeed: (speed: number) => void;
  /** Speed Mode clock is stopped. */
  isPaused: boolean;
  setIsPaused: Dispatch<SetStateAction<boolean>>;
  /** Speed Mode clock runs backwards. */
  isReversed: boolean;
  setIsReversed: Dispatch<SetStateAction<boolean>>;
  rotationSpeedMinutes: number;
  setRotationSpeedMinutes: Dispatch<SetStateAction<number>>;
  /** Whether auto-rotation is enabled for planet modal 3D model */
  modalAutoRotate: boolean;
  setModalAutoRotate: (enabled: boolean) => void;
}

const SimulationSpeedContext = createContext<
  SimulationSpeedContextType | undefined
>(undefined);


export function SimulationSpeedProvider({ children }: { children: ReactNode }) {
  const [simulationSpeed, setSimulationSpeedState] =
    useState<number>(50_000);
  const [isPaused, setIsPaused] = useState(false);
  const [isReversed, setIsReversed] = useState(false);
  const [rotationSpeedMinutes, setRotationSpeedMinutes] = useState<number>(15);
  const [modalAutoRotate, setModalAutoRotateState] = useState<boolean>(true);

  const setSimulationSpeed = useCallback((speed: number) => {
    // Keep typed speeds exact (whole numbers); the slider rounds its own values.
    setSimulationSpeedState(Math.round(clampSpeed(speed)));
  }, []);

  const setModalAutoRotate = useCallback((enabled: boolean) => {
    setModalAutoRotateState(enabled);
  }, []);

  const contextValue = useMemo<SimulationSpeedContextType>(
    () => ({
      simulationSpeed,
      setSimulationSpeed,
      isPaused,
      setIsPaused,
      isReversed,
      setIsReversed,
      rotationSpeedMinutes,
      setRotationSpeedMinutes,
      modalAutoRotate,
      setModalAutoRotate,
    }),
    [
      simulationSpeed,
      setSimulationSpeed,
      isPaused,
      isReversed,
      rotationSpeedMinutes,
      setRotationSpeedMinutes,
      modalAutoRotate,
      setModalAutoRotate,
    ],
  );

  return (
    <SimulationSpeedContext.Provider value={contextValue}>
      {children}
    </SimulationSpeedContext.Provider>
  );
}

export function useSimulationSpeed() {
  const context = useContext(SimulationSpeedContext);
  if (context === undefined) {
    throw new Error(
      "useSimulationSpeed must be used within a SimulationSpeedProvider",
    );
  }
  return context;
}

export function useRotationSpeed() {
  const context = useContext(SimulationSpeedContext);
  if (context === undefined) {
    throw new Error(
      "useRotationSpeed must be used within a SimulationSpeedProvider",
    );
  }
  return {
    rotationSpeedMinutes: context.rotationSpeedMinutes,
    setRotationSpeedMinutes: context.setRotationSpeedMinutes,
  };
}
