"use client";

import { SceneHtml } from "./scene-html";
import { PlanetData } from "@/data/planet-types";
import { useGetLabelDistance } from "@/hooks/useGetLabelDistance";
import { SUN_GLOW_MIN_PX } from "./sun-glow";

export function PlanetLabel({
  planet,
  onClick,
}: {
  planet: PlanetData;
  onClick: (planet: PlanetData) => void;
}) {
  const { anchorRef, labelRef } = useGetLabelDistance({
    planet,
    // The Sun's glow is visibly bright out to about a third of its diameter.
    minClearancePx: planet.name === "Sun" ? SUN_GLOW_MIN_PX / 3 : 0,
  });

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClick(planet);
  };

  return (
    <group ref={anchorRef}>
      {/* Anchored at the body's center; the hook lifts the label above the disk in pixels. */}
      <SceneHtml zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <div ref={labelRef} style={{ transform: "translate(-50%, calc(-100% - 8px))" }}>
          <button
            type="button"
            onClick={handleClick}
            style={{ pointerEvents: "auto" }}
            className="bg-black/70 text-white px-2 py-1 rounded text-sm whitespace-nowrap cursor-pointer hover:bg-black/90"
          >
            {planet.name}
          </button>
        </div>
      </SceneHtml>
    </group>
  );
}
