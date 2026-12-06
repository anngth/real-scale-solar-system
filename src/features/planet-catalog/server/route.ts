/**
 * API Route: server-side proxy for the Solar System OpenData API, so the API key
 * never reaches the browser.
 *
 * Upstream answers are cached in-process for an hour and failures for a
 * minute. There are only eight planets, so each instance calls upstream at most
 * about eight times an hour while it is healthy, and eight times a minute while
 * it is failing, however many clients (or spoofed IPs) ask. The per-IP rate
 * limit is a second layer.
 */

import { isValidAPIResponse, type APIResponse } from "@/features/planet-catalog/domain/planet-api-types";
import { fetchPlanetFromUpstream } from "@/features/planet-catalog/server/upstream-client";
import { checkRateLimit, PLANETS_API_RATE_LIMIT_BUCKET } from "@/features/planet-catalog/server/rate-limit";
import { createTtlCache } from "@/features/planet-catalog/server/ttl-cache";

export const runtime = "edge";

const API_BASE_URL = "https://api.le-systeme-solaire.net/rest/bodies";
const API_TIMEOUT_MS = 10_000;
const UPSTREAM_CACHE_TTL_MS = 60 * 60 * 1000;
const UPSTREAM_FAILURE_TTL_MS = 60 * 1000;
const SUPPORTED_PLANETS = new Set([
  "mercury",
  "venus",
  "earth",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
]);

/** Failure with a client-safe message; details go to the server log only. */
class UpstreamError extends Error {
  constructor(
    readonly status: number,
    readonly publicMessage: string,
    detail: string,
  ) {
    super(detail);
    this.name = "UpstreamError";
  }
}

const planetCache = createTtlCache<APIResponse>(UPSTREAM_CACHE_TTL_MS, {
  failureTtlMs: UPSTREAM_FAILURE_TTL_MS,
});

/** Empties the upstream cache. For tests. */
export function clearPlanetCache(): void {
  planetCache.clear();
}

function jsonResponse(
  body: unknown,
  init?: { status?: number; headers?: HeadersInit },
): Response {
  return new Response(JSON.stringify(body), {
    status: init?.status ?? 200,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
}

async function loadPlanet(planetName: string): Promise<APIResponse> {
  const apiKey = process.env.SOLAR_SYSTEM_API_KEY;
  if (!apiKey) {
    throw new UpstreamError(
      503,
      "Planet data service is unavailable",
      "SOLAR_SYSTEM_API_KEY is not configured on the server",
    );
  }

  const controller = new AbortController();
  // Covers the body read too, so a slow upstream body cannot hang the request.
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const response = await fetchPlanetFromUpstream(`${API_BASE_URL}/${planetName}`, {
      apiKey,
      signal: controller.signal,
    });

    if (!response.ok) {
      const hint =
        response.status === 401 || response.status === 403
          ? " (check the SOLAR_SYSTEM_API_KEY secret)"
          : "";
      throw new UpstreamError(502, "Upstream request failed", `Upstream returned ${response.status}${hint}`);
    }

    const data: unknown = await response.json();
    if (!isValidAPIResponse(data)) {
      throw new UpstreamError(502, "Upstream request failed", "Upstream returned an unexpected body");
    }
    return data;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new UpstreamError(504, "Request timeout", `Upstream did not answer within ${API_TIMEOUT_MS} ms`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  const planetName = name.trim().toLowerCase();

  if (!SUPPORTED_PLANETS.has(planetName)) {
    return jsonResponse({ error: "Unsupported planet name" }, { status: 400 });
  }

  const rateLimitResponse = await checkRateLimit(request, PLANETS_API_RATE_LIMIT_BUCKET);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const data = await planetCache.get(planetName, () => loadPlanet(planetName));
    return jsonResponse(data, {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error(`Failed to fetch planet data for ${planetName}:`, error);
    if (error instanceof UpstreamError) {
      return jsonResponse({ error: error.publicMessage }, { status: error.status });
    }
    return jsonResponse({ error: "Failed to fetch planet data" }, { status: 500 });
  }
}
