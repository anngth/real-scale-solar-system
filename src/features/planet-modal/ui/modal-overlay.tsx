"use client";

import { useEffect } from "react";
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
  // Esc closes the panel, unless another control already used the key.
  useEffect(() => {
    if (!planet) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [planet, onClose]);

  if (!planet) return null;

  return (
    <div
      className="fixed inset-0 z-modal"
      role="dialog"
      aria-modal="true"
      aria-label={`${planet.name} information`}
      onClick={(e) => e.stopPropagation()}
    >
      <PlanetInfo planet={planet} onClose={onClose} onFocus={() => onFocusPlanet(planet)} />
    </div>
  );
}
