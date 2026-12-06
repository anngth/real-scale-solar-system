import { afterEach, describe, expect, it, vi } from "vitest";
import {
  checkRateLimit,
  PLANETS_API_RATE_LIMIT_BUCKET,
} from "@/features/planet-catalog/server/rate-limit";

function stubCacheApi() {
  const entries = new Map<string, Response>();
  const cache = {
    match: vi.fn((request: Request) => entries.get(request.url)),
    put: vi.fn((request: Request, response: Response) => {
      entries.set(request.url, response.clone());
      return Promise.resolve();
    }),
  };

  vi.stubGlobal("caches", { default: cache });
  return cache;
}

describe("checkRateLimit", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it.each([
    { cacheStorage: undefined, ip: "198.51.100.50", runtime: "without CacheStorage" },
    { cacheStorage: { open: vi.fn() }, ip: "198.51.100.51", runtime: "with standard CacheStorage" },
  ])("limits requests in memory $runtime", async ({ cacheStorage, ip }) => {
    vi.stubGlobal("caches", cacheStorage);
    const request = new Request("https://example.com/api/planets/earth", {
      headers: { "x-forwarded-for": ip },
    });

    for (let attempt = 0; attempt < 30; attempt += 1) {
      await expect(
        checkRateLimit(request, PLANETS_API_RATE_LIMIT_BUCKET),
      ).resolves.toBeNull();
    }

    const limited = await checkRateLimit(
      request,
      PLANETS_API_RATE_LIMIT_BUCKET,
    );

    expect(limited?.status).toBe(429);
    await expect(limited?.json()).resolves.toEqual({
      error: "Too many requests. Please try again later.",
    });
    expect(limited?.headers.get("Retry-After")).toBe("60");
  });

  it("bounds the in-memory fallback by evicting the oldest buckets", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2030-01-01T00:00:00.000Z"));

    const bucket = "test/memory-cap";
    const oldestRequest = new Request("https://example.com/api/planets/earth", {
      headers: { "x-forwarded-for": "198.51.100.60" },
    });

    for (let attempt = 0; attempt < 30; attempt += 1) {
      await expect(checkRateLimit(oldestRequest, bucket)).resolves.toBeNull();
    }
    await expect(checkRateLimit(oldestRequest, bucket)).resolves.toHaveProperty(
      "status",
      429,
    );

    for (let index = 0; index < 1024; index += 1) {
      const request = new Request("https://example.com/api/planets/earth", {
        headers: { "x-forwarded-for": `203.0.113.${index}` },
      });

      await expect(checkRateLimit(request, bucket)).resolves.toBeNull();
    }

    await expect(checkRateLimit(oldestRequest, bucket)).resolves.toBeNull();
  });

  it("limits requests after the shared bucket reaches the window cap", async () => {
    const cache = stubCacheApi();
    const request = new Request("https://example.com/api/planets/earth", {
      headers: { "cf-connecting-ip": "203.0.113.10" },
    });

    for (let attempt = 0; attempt < 30; attempt += 1) {
      await expect(
        checkRateLimit(request, PLANETS_API_RATE_LIMIT_BUCKET),
      ).resolves.toBeNull();
    }

    const limited = await checkRateLimit(
      request,
      PLANETS_API_RATE_LIMIT_BUCKET,
    );

    expect(limited?.status).toBe(429);
    await expect(limited?.json()).resolves.toEqual({
      error: "Too many requests. Please try again later.",
    });
    expect(limited?.headers.get("Retry-After")).toBe("60");
    expect(cache.put).toHaveBeenCalledTimes(30);
  });

  it("keys Workers buckets on cf-connecting-ip, not x-forwarded-for", async () => {
    // Cloudflare sets cf-connecting-ip itself; x-forwarded-for is client-controlled.
    const cache = stubCacheApi();
    const request = (ip: string, forwarded: string) =>
      new Request("https://example.com/api/planets/earth", {
        headers: { "cf-connecting-ip": ip, "x-forwarded-for": forwarded },
      });

    await checkRateLimit(request("203.0.113.10", "198.51.100.1"), PLANETS_API_RATE_LIMIT_BUCKET);
    await checkRateLimit(request("203.0.113.11", "198.51.100.2"), PLANETS_API_RATE_LIMIT_BUCKET);

    const cacheKeys = cache.put.mock.calls.map(([key]) => key.url);
    expect(cacheKeys).toEqual([
      "https://rate-limit.internal/api/planets?ip=203.0.113.10",
      "https://rate-limit.internal/api/planets?ip=203.0.113.11",
    ]);
  });

  it("ignores cf-connecting-ip outside Workers, where any client could send it", async () => {
    vi.stubGlobal("caches", undefined);
    const bucket = "test/spoofed-cf-header";

    for (let attempt = 0; attempt < 30; attempt += 1) {
      const request = new Request("https://example.com/api/planets/earth", {
        headers: { "cf-connecting-ip": `203.0.113.${attempt}`, "x-forwarded-for": "198.51.100.70" },
      });
      await expect(checkRateLimit(request, bucket)).resolves.toBeNull();
    }

    const spoofed = new Request("https://example.com/api/planets/earth", {
      headers: { "cf-connecting-ip": "203.0.113.99", "x-forwarded-for": "198.51.100.70" },
    });
    await expect(checkRateLimit(spoofed, bucket)).resolves.toHaveProperty("status", 429);
  });

  it("uses the first forwarded IP outside Workers so clients behind a proxy do not share one bucket", async () => {
    vi.stubGlobal("caches", undefined);
    const bucket = "test/forwarded-first-hop";
    const request = (forwarded: string) =>
      new Request("https://example.com/api/planets/earth", {
        headers: { "x-forwarded-for": forwarded },
      });

    for (let attempt = 0; attempt < 30; attempt += 1) {
      await checkRateLimit(request("203.0.113.20, 198.51.100.1"), bucket);
    }

    await expect(checkRateLimit(request("203.0.113.20, 198.51.100.1"), bucket)).resolves.toHaveProperty("status", 429);
    await expect(checkRateLimit(request("203.0.113.21, 198.51.100.1"), bucket)).resolves.toBeNull();
  });
});
