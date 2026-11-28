import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { MakeTime, type Body } from "astronomy-engine";
import { type Group } from "three";
import {
  getSceneOrientation,
  getScenePosition,
} from "@/features/planet-rendering/domain/heliocentric-scene";

export function usePlanetMovement(
  body: Body,
  simulationTime: RefObject<number>,
  surfaceRef: RefObject<Group | null>,
  positionRef?: RefObject<Group | null>,
) {
  const appliedTime = useRef<number | null>(null);

  useFrame(() => {
    const surface = surfaceRef.current;
    const timestamp = simulationTime.current;
    if (!surface || appliedTime.current === timestamp) return;

    const time = MakeTime(new Date(timestamp));
    if (positionRef?.current) {
      positionRef.current.position.copy(getScenePosition(body, time));
    }
    surface.quaternion.copy(getSceneOrientation(body, time));
    appliedTime.current = timestamp;
  });
}
