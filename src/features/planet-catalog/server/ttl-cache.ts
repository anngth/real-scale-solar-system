/**
 * Small in-process cache that keeps each value for `ttlMs` and shares one
 * in-flight load between concurrent callers for the same key.
 *
 * A failed load is remembered for `failureTtlMs` (0 = not at all), so callers
 * get the same error back instead of each retrying the source while it is down.
 */
export function createTtlCache<T>(
  ttlMs: number,
  { failureTtlMs = 0, now = () => Date.now() }: { failureTtlMs?: number; now?: () => number } = {},
) {
  type Entry = { ok: true; value: T; expiresAt: number } | { ok: false; error: unknown; expiresAt: number };
  const entries = new Map<string, Entry>();
  const pending = new Map<string, Promise<T>>();

  return {
    async get(key: string, load: () => Promise<T>): Promise<T> {
      const entry = entries.get(key);
      if (entry && entry.expiresAt > now()) {
        if (entry.ok) return entry.value;
        throw entry.error;
      }

      const inFlight = pending.get(key);
      if (inFlight) return inFlight;

      const promise = load()
        .then(
          (value) => {
            entries.set(key, { ok: true, value, expiresAt: now() + ttlMs });
            return value;
          },
          (error: unknown) => {
            if (failureTtlMs > 0) {
              entries.set(key, { ok: false, error, expiresAt: now() + failureTtlMs });
            } else {
              entries.delete(key);
            }
            throw error;
          },
        )
        .finally(() => pending.delete(key));
      pending.set(key, promise);
      return promise;
    },
    clear(): void {
      entries.clear();
      pending.clear();
    },
  };
}
