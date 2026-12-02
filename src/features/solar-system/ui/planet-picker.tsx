import { memo } from "react";
import type { PlanetData } from "@/data/planet-types";
import { planetData, sunData } from "@/data/planet-data";
import { cn } from "@/shared/ui/cn";

const BODIES: PlanetData[] = [sunData, ...planetData];

type PlanetPickerProps = {
  focusedPlanet: PlanetData | null;
  onSelect: (planet: PlanetData) => void;
  onOverview: () => void;
};

const buttonClass = "rounded px-2.5 py-1.5 text-xs text-white transition-colors hover:bg-gray-700";
const activeClass = "bg-blue-600 hover:bg-blue-600";

/** Row of body names; picking one flies the camera to it and follows it. */
export const PlanetPicker = memo(function PlanetPicker({
  focusedPlanet,
  onSelect,
  onOverview,
}: PlanetPickerProps) {
  return (
    <nav
      aria-label="Fly to"
      className="absolute left-4 right-4 top-16 z-buttons overflow-x-auto lg:left-1/2 lg:right-auto lg:top-4 lg:-translate-x-1/2"
    >
      <ul className="flex w-max gap-1 rounded-md bg-black/80 p-1">
        <li className="border-r border-white/20 pr-1">
          <button
            type="button"
            aria-pressed={!focusedPlanet}
            onClick={onOverview}
            className={cn(buttonClass, !focusedPlanet && activeClass)}
          >
            Overview
          </button>
        </li>
        {BODIES.map((body) => {
          const active = focusedPlanet?.name === body.name;
          return (
            <li key={body.name}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(body)}
                className={cn(buttonClass, active && activeClass)}
              >
                {body.name}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
});
