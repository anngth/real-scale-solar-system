"use client";

import { memo, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { SceneHtml } from "@/features/planet-rendering/ui/planet/scene-html";
import { BufferAttribute, BufferGeometry, type Group } from "three";
import { moonsOf, type MoonData, type MoonParent } from "@/features/moons/data/moon-data";
import {
  MOON_ORBIT_POINTS,
  getMoonOffsets,
  writeMoonOrbit,
} from "@/features/moons/domain/moon-positions";
import { isMoonVisible } from "@/features/moons/domain/moon-visibility";
import { useGetLabelDistance } from "@/hooks/useGetLabelDistance";
import { kmToSceneUnits } from "@/utils/physics-constants";

type PlanetMoonsProps = {
  parent: MoonParent;
  simulationTime: RefObject<number>;
  /** Name labels; meant for when the camera follows the parent planet. */
  showLabels: boolean;
  /** Orbit lines; meant for when the camera follows the parent planet. */
  showOrbits: boolean;
};

/**
 * The parent planet's moons at true size and true distance. Rendered inside the
 * planet's positioned group, so every position here is relative to the planet's centre.
 */
export const PlanetMoons = memo(function PlanetMoons({
  parent,
  simulationTime,
  showLabels,
  showOrbits,
}: PlanetMoonsProps) {
  const moons = useMemo(() => moonsOf(parent), [parent]);
  const groups = useRef<Record<string, Group | null>>({});
  const lastTimestamp = useRef<number | null>(null);
  const visibility = useRef<Record<string, boolean>>({});
  const [visible, setVisible] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(moons.map((moon) => [moon.name, true])));

  useFrame(() => {
    const timestamp = simulationTime.current;
    const previous = lastTimestamp.current;
    lastTimestamp.current = timestamp;

    // Visibility is checked every frame, so moons hidden at speed reappear once paused.
    const step = previous === null ? 0 : timestamp - previous;
    let changed = false;
    for (const moon of moons) {
      const wasVisible = visibility.current[moon.name] ?? true;
      const nowVisible = isMoonVisible(step, moon.periodDays, wasVisible);
      visibility.current[moon.name] = nowVisible;
      if (nowVisible !== wasVisible) changed = true;
    }
    if (changed) setVisible({ ...visibility.current });
    if (previous === timestamp) return;

    const offsets = getMoonOffsets(parent, new Date(timestamp));
    for (const moon of moons) {
      groups.current[moon.name]?.position.copy(offsets[moon.name]);
    }
  });

  return (
    <>
      {moons.map((moon) => (
        <group key={moon.name} visible={visible[moon.name]}>
          {showOrbits && visible[moon.name] && (
            <MoonOrbit moon={moon} simulationTime={simulationTime} />
          )}
          <group ref={(group) => { groups.current[moon.name] = group; }}>
            <mesh>
              <sphereGeometry args={[kmToSceneUnits(moon.diameterInKm / 2), 32, 32]} />
              <meshStandardMaterial color={moon.color} roughness={1} metalness={0} />
            </mesh>
            {showLabels && visible[moon.name] && <MoonLabel moon={moon} />}
          </group>
        </group>
      ))}
    </>
  );
});

function MoonOrbit({ moon, simulationTime }: { moon: MoonData; simulationTime: RefObject<number> }) {
  const orbitEpoch = useRef<number | null>(null);
  const geometry = useMemo(() => {
    const line = new BufferGeometry();
    line.setAttribute("position", new BufferAttribute(new Float32Array(MOON_ORBIT_POINTS * 3), 3));
    return line;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  // Rebuilt once the moon has moved one sample along, so the line stays on the moon.
  const refreshMs = (moon.periodDays * 86_400_000) / MOON_ORBIT_POINTS;

  useFrame(() => {
    const timestamp = simulationTime.current;
    if (orbitEpoch.current !== null && Math.abs(timestamp - orbitEpoch.current) < refreshMs) return;
    const position = geometry.getAttribute("position") as BufferAttribute;
    writeMoonOrbit(moon.parent, moon.name, moon.periodDays, timestamp, position.array as Float32Array);
    position.needsUpdate = true;
    geometry.computeBoundingSphere();
    orbitEpoch.current = timestamp;
  });

  return (
    <lineLoop renderOrder={-1} geometry={geometry}>
      <lineBasicMaterial color="#9ca3af" opacity={0.35} transparent depthWrite={false} />
    </lineLoop>
  );
}

function MoonLabel({ moon }: { moon: MoonData }) {
  const { anchorRef, labelRef } = useGetLabelDistance({ planet: moon });
  return (
    <group ref={anchorRef}>
      <SceneHtml zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <div ref={labelRef} style={{ transform: "translate(-50%, calc(-100% - 8px))" }}>
          <span className="whitespace-nowrap rounded bg-black/60 px-1.5 py-0.5 text-xs text-gray-200">
            {moon.name}
          </span>
        </div>
      </SceneHtml>
    </group>
  );
}
