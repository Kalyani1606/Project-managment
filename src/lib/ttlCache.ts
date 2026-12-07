type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

const globalCache = globalThis as unknown as {
  __phTtlCache?: Map<string, CacheEntry<unknown>>;
  __phTtlInflight?: Map<string, Promise<unknown>>;
};

function getStore(): Map<string, CacheEntry<unknown>> {
  if (!globalCache.__phTtlCache) {
    globalCache.__phTtlCache = new Map();
  }
  return globalCache.__phTtlCache;
}

function getInflight(): Map<string, Promise<unknown>> {
  if (!globalCache.__phTtlInflight) {
    globalCache.__phTtlInflight = new Map();
  }
  return globalCache.__phTtlInflight;
}

export async function withTtlCache<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const store = getStore();
  const now = Date.now();
  const hit = store.get(key) as CacheEntry<T> | undefined;
  if (hit && hit.expiresAt > now) {
    return hit.value;
  }

  const inflight = getInflight();
  const pending = inflight.get(key) as Promise<T> | undefined;
  if (pending) {
    return pending;
  }

  const promise = loader()
    .then((value) => {
      store.set(key, { value, expiresAt: Date.now() + ttlMs });
      return value;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}

export function invalidateTtlCache(prefix?: string) {
  const store = getStore();
  const inflight = getInflight();
  if (!prefix) {
    store.clear();
    inflight.clear();
    return;
  }
  for (const key of Array.from(store.keys())) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
  for (const key of Array.from(inflight.keys())) {
    if (key.startsWith(prefix)) {
      inflight.delete(key);
    }
  }
}
