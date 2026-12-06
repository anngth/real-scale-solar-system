/**
 * Small in-process cache that keeps each value for `ttlMs` and shares one
 * in-flight load between concurrent callers for the same key. A failed load is
 * not cached, so the next caller tries again.
 */
export function createTtlCache<T>(ttlMs: number, now: () => number = Date.now) {
  const values = new Map<string, { value: T; expiresAt: number }>();
  const pending = new Map<string, Promise<T>>();

  return {
    async get(key: string, load: () => Promise<T>): Promise<T> {
      const cached = values.get(key);
      if (cached && cached.expiresAt > now()) return cached.value;

      const inFlight = pending.get(key);
      if (inFlight) return inFlight;

      const promise = load()
        .then((value) => {
          values.set(key, { value, expiresAt: now() + ttlMs });
          return value;
        })
        .finally(() => pending.delete(key));
      pending.set(key, promise);
      return promise;
    },
    clear(): void {
      values.clear();
      pending.clear();
    },
  };
}
