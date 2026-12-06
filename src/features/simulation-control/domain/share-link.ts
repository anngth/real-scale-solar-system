import { MAX_SIMULATION_DATE, MIN_SIMULATION_DATE } from "@/utils/astronomy-calculations";
import { MAX_SPEED, MIN_SPEED } from "@/features/simulation-control/domain/speed-scale";

/** View state a link restores. Fields a link leaves out keep their defaults. */
export type ShareState = {
  /** Simulated instant, ms since epoch. */
  time: number;
  mode: "speed" | "date";
  /** Lower-case body name ("sun", "earth", …), or null for the overview. */
  focus: string | null;
  speed: number;
  isReversed: boolean;
  isPaused: boolean;
};

/** Builds a link to `baseUrl` (its query and hash are replaced) that restores `state`. */
export function buildShareUrl(baseUrl: string, state: ShareState): string {
  const url = new URL(baseUrl);
  url.hash = "";
  const params = new URLSearchParams();
  params.set("t", new Date(state.time).toISOString());
  if (state.mode === "date") params.set("mode", "date");
  if (state.focus) params.set("focus", state.focus);
  if (state.mode === "speed") {
    params.set("speed", String(state.speed));
    if (state.isReversed) params.set("reverse", "1");
    if (state.isPaused) params.set("paused", "1");
  }
  url.search = params.toString();
  return url.toString();
}

/**
 * Reads a share link's query string. Values that are missing, malformed or outside the
 * supported ranges are left out rather than clamped, so a bad link falls back to defaults.
 */
export function parseShareParams(search: string): Partial<ShareState> {
  const params = new URLSearchParams(search);
  const state: Partial<ShareState> = {};

  const t = params.get("t");
  if (t) {
    const time = Date.parse(t);
    if (
      Number.isFinite(time) &&
      time >= MIN_SIMULATION_DATE.getTime() &&
      time <= MAX_SIMULATION_DATE.getTime()
    ) {
      state.time = time;
    }
  }

  if (params.get("mode") === "date") state.mode = "date";

  const focus = params.get("focus");
  if (focus) state.focus = focus.toLowerCase();

  const speedParam = params.get("speed");
  const speed = speedParam ? Number(speedParam) : Number.NaN;
  if (Number.isFinite(speed) && speed >= MIN_SPEED && speed <= MAX_SPEED) {
    state.speed = Math.round(speed);
  }

  if (params.get("reverse") === "1") state.isReversed = true;
  if (params.get("paused") === "1") state.isPaused = true;

  return state;
}
