const PREFIX = 'artist_exchange_v1:';
const memoryBuckets = new Map<string, Map<string, unknown>>();

function getBucket(name: string): Map<string, unknown> {
  if (!memoryBuckets.has(name)) memoryBuckets.set(name, new Map());
  return memoryBuckets.get(name)!;
}

function readStorage(collection: string): Record<string, unknown> {
  if (typeof window === 'undefined') {
    const map = getBucket(collection);
    return Object.fromEntries(map.entries());
  }
  try {
    const raw = window.localStorage.getItem(PREFIX + collection);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function writeStorage(collection: string, data: Record<string, unknown>) {
  if (typeof window === 'undefined') {
    memoryBuckets.set(collection, new Map(Object.entries(data)));
    return;
  }
  try {
    window.localStorage.setItem(PREFIX + collection, JSON.stringify(data));
  } catch {
    // storage quota or private mode
  }
}

export function storeSet(collection: string, id: string, data: unknown) {
  const bucket = readStorage(collection);
  bucket[id] = data;
  writeStorage(collection, bucket);
}

export function storeGet<T>(collection: string, id: string): T | null {
  const bucket = readStorage(collection);
  return (bucket[id] as T) ?? null;
}

export function storeQueryByUserId<T extends { userId: string }>(
  collection: string,
  userId: string
): T[] {
  const bucket = readStorage(collection);
  const results: T[] = [];
  for (const val of Object.values(bucket)) {
    const typed = val as T;
    if (typed?.userId === userId) results.push(typed);
  }
  return results;
}

export function storeDelete(collection: string, id: string) {
  const bucket = readStorage(collection);
  delete bucket[id];
  writeStorage(collection, bucket);
}
