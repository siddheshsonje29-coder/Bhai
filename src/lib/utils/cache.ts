interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class ShortTtlCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private readonly defaultTtlMs: number;

  constructor(defaultTtlMs = 45_000) {
    this.defaultTtlMs = defaultTtlMs;
  }

  get<T>(key: string): { hit: true; value: T } | { hit: false } {
    const entry = this.store.get(key);
    if (!entry) {
      return { hit: false };
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return { hit: false };
    }
    return { hit: true, value: entry.value as T };
  }

  set<T>(key: string, value: T, ttlMs = this.defaultTtlMs): void {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  invalidateStudent(studentId: string): void {
    const prefix = `${studentId}:`;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  clear(): void {
    this.store.clear();
  }
}

const globalForCache = globalThis as unknown as {
  bhaiReadCache: ShortTtlCache | undefined;
};

export const readCache = globalForCache.bhaiReadCache ?? new ShortTtlCache(45_000);

if (process.env.NODE_ENV !== "production") {
  globalForCache.bhaiReadCache = readCache;
}
