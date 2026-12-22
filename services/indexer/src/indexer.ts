/** In-memory event index that survives reorgs by re-reading a trailing window on every sync. */
export type IndexedEvent = { id: string; blockNumber: bigint };
export type EventSource<T extends IndexedEvent> = {
  head(): Promise<bigint>;
  events(from: bigint, to: bigint): Promise<T[]>;
};

/** Optional permanent storage. `save` replaces everything from block `from` up to `cursor`. */
export type IndexStorage<T> = {
  load(): Promise<{ cursor: bigint; events: T[] } | null>;
  save(from: bigint, events: T[], cursor: bigint): Promise<void>;
};

export async function retry<T>(task: () => Promise<T>, attempts = 3, delayMs = 300): Promise<T> {
  for (let i = 1; ; i++) {
    try { return await task(); }
    catch (error) {
      if (i >= attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, delayMs * i));
    }
  }
}

export function createIndexer<T extends IndexedEvent>(
  source: EventSource<T>,
  options: { startBlock: bigint; reorgDepth?: bigint; chunk?: bigint; retryDelayMs?: number; maxChunks?: number; persist?: IndexStorage<T> },
) {
  const { startBlock, reorgDepth = 64n, chunk = 9_000n, retryDelayMs = 300, maxChunks = Infinity, persist } = options;
  const store = new Map<string, T>();
  let cursor: bigint | null = null;
  let unsavedFrom: bigint | null = null;
  let running: Promise<void> | null = null;

  async function restore() {
    try {
      const saved = await persist?.load();
      if (!saved) return;
      for (const event of saved.events) store.set(event.id, event);
      cursor = saved.cursor;
    } catch (error) {
      // The chain stays the source of truth, so a database outage only makes the first sync slower.
      console.error("Index storage could not be read:", (error as Error).message);
    }
  }

  async function run() {
    if (cursor === null) await restore();
    const head = await retry(() => source.head(), 3, retryDelayMs);
    let from = cursor === null ? startBlock : cursor - reorgDepth;
    if (from < startBlock) from = startBlock;
    const fresh: T[] = [];
    let end = from - 1n;
    for (let a = from, step = 0; a <= head && step < maxChunks; a += chunk + 1n, step++) {
      end = a + chunk < head ? a + chunk : head;
      fresh.push(...(await retry(() => source.events(a, end), 3, retryDelayMs)));
    }
    if (end < from) return;
    // Commit only after every read succeeded.
    for (const [id, event] of store) if (event.blockNumber >= from) store.delete(id);
    for (const event of fresh) store.set(event.id, event);
    cursor = end;
    if (!persist) return;
    unsavedFrom = unsavedFrom === null || from < unsavedFrom ? from : unsavedFrom;
    const since = unsavedFrom;
    try {
      await persist.save(since, [...store.values()].filter((e) => e.blockNumber >= since), end);
      unsavedFrom = null;
    } catch (error) {
      console.error("Index storage could not be written:", (error as Error).message);
    }
  }

  return {
    sync: () => (running ??= run().finally(() => { running = null; })),
    list: () => [...store.values()].sort((a, b) => Number(b.blockNumber - a.blockNumber)),
    head: () => cursor,
  };
}
