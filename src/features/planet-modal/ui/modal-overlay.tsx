"use client";

import { PlanetData } from "@/data/planet-types";
import { PlanetInfo } from "@/features/planet-modal/ui/planet-info";

export function ModalOverlay({
  planet,
  onClose,
  onFocusPlanet,
}: {
  planet: PlanetData | null;
  onClose: () => void;
  onFocusPlanet: (planet: PlanetData) => void;
}) {
  if (!planet) return null;

  return (
    <div className="fixed inset-0 z-modal" onClick={(e) => e.stopPropagation()}>
      <PlanetInfo planet={planet} onClose={onClose} onFocus={() => onFocusPlanet(planet)} />
    </div>
  );
}
