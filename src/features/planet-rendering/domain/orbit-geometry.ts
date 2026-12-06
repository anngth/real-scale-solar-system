const INNER_PLANETS = new Set(["Mercury", "Venus", "Earth", "Mars"]);

/** Orbit line colour: lighter for the inner planets, darker for the outer ones. */
export function getOrbitColor(planetName: string): string {
  return INNER_PLANETS.has(planetName) ? "#888888" : "#666666";
}
