import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearPlanetCache, GET } from "@/features/planet-catalog/server/route";
import { createTtlCache } from "@/features/planet-catalog/server/ttl-cache";

const earth = { id: "terre", name: "La Terre", englishName: "Earth", isPlanet: true };

let ipCounter = 0;
function callRoute(name: string) {
  ipCounter += 1;
  const request = new Request(`https://example.com/api/planets/${name}`, {
    headers: { "x-forwarded-for": `192.0.2.${ipCounter}` },
  });
  return GET(request, { params: Promise.resolve({ name }) });
}

describe("GET /api/planets/[name]", () => {
  beforeEach(() => {
    clearPlanetCache();
    vi.stubGlobal("caches", undefined);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("rejects names outside the allowlist before calling upstream", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const response = await callRoute("pluto");

    expect(response.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("does not reveal server configuration when the key is missing", async () => {
    vi.stubEnv("SOLAR_SYSTEM_API_KEY", "");

    const response = await callRoute("earth");
    const body = await response.text();

    expect(response.status).toBe(503);
    expect(body).not.toMatch(/SOLAR_SYSTEM_API_KEY|secret|worker/i);
  });

  it("hides upstream auth failures behind a generic 502", async () => {
    vi.stubEnv("SOLAR_SYSTEM_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 401 })));

    const response = await callRoute("earth");

    expect(response.status).toBe(502);
    expect(await response.text()).not.toMatch(/SOLAR_SYSTEM_API_KEY|secret|401/i);
  });

  it("serves repeat requests from cache, so new client IPs cannot drain the upstream quota", async () => {
    vi.stubEnv("SOLAR_SYSTEM_API_KEY", "test-key");
    const fetchSpy = vi.fn().mockImplementation(async () => Response.json(earth));
    vi.stubGlobal("fetch", fetchSpy);

    const responses = await Promise.all([callRoute("earth"), callRoute("earth"), callRoute("Earth")]);
    await callRoute("earth");

    for (const response of responses) {
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual(earth);
    }
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("rejects an unexpected upstream body and holds the failure for a minute", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2030-01-01T00:00:00Z"));
    vi.stubEnv("SOLAR_SYSTEM_API_KEY", "test-key");
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ unexpected: true }))
      .mockResolvedValueOnce(Response.json(earth));
    vi.stubGlobal("fetch", fetchSpy);

    expect((await callRoute("earth")).status).toBe(502);
    expect((await callRoute("earth")).status).toBe(502);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    vi.setSystemTime(new Date("2030-01-01T00:01:00Z"));
    expect((await callRoute("earth")).status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
});

describe("createTtlCache", () => {
  it("reloads a value once its time to live has passed", async () => {
    let now = 0;
    const cache = createTtlCache<number>(1000, { now: () => now });
    const load = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2);

    await expect(cache.get("k", load)).resolves.toBe(1);
    now = 999;
    await expect(cache.get("k", load)).resolves.toBe(1);
    now = 1000;
    await expect(cache.get("k", load)).resolves.toBe(2);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("forgets a failed load by default", async () => {
    const cache = createTtlCache<number>(1000);
    const load = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce(3);

    await expect(cache.get("k", load)).rejects.toThrow("down");
    await expect(cache.get("k", load)).resolves.toBe(3);
  });

  it("returns a remembered failure until its time to live has passed", async () => {
    let now = 0;
    const cache = createTtlCache<number>(1000, { failureTtlMs: 100, now: () => now });
    const load = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce(3);

    await expect(cache.get("k", load)).rejects.toThrow("down");
    now = 99;
    await expect(cache.get("k", load)).rejects.toThrow("down");
    now = 100;
    await expect(cache.get("k", load)).resolves.toBe(3);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
