"use client";

import { Ring } from "@react-three/drei";
import { DoubleSide } from "three";
import type { PlanetData } from "@/data/planet-types";
import { planetRingBands } from "@/features/planet-rendering/domain/planet-rings";

export function PlanetRings({ planet, radius }: { planet: PlanetData; radius: number }) {
  const bands = planetRingBands[planet.name];
  if (!bands) return null;

  const scale = radius / (planet.diameterInKm / 2);
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      {bands.map(([name, innerRadiusKm, outerRadiusKm, opacity]) => (
        <Ring key={name} args={[innerRadiusKm * scale, outerRadiusKm * scale, 96]}>
          <meshBasicMaterial
            color={planet.ringColor}
            opacity={opacity}
            side={DoubleSide}
            transparent
            depthWrite={false}
          />
        </Ring>
      ))}
    </group>
  );
}
