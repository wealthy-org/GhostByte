/** In-memory event index that survives reorgs by re-reading a trailing window on every sync. */
export type IndexedEvent = { id: string; blockNumber: bigint };
export type EventSource<T extends IndexedEvent> = {
  head(): Promise<bigint>;
  events(from: bigint, to: bigint): Promise<T[]>;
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

export function createIndexer<T extends IndexedEvent>(source: EventSource<T>, options: { startBlock: bigint; reorgDepth?: bigint; chunk?: bigint; retryDelayMs?: number }) {
  const { startBlock, reorgDepth = 64n, chunk = 9_000n, retryDelayMs = 300 } = options;
  const store = new Map<string, T>();
  let cursor: bigint | null = null;
  let running: Promise<void> | null = null;

  async function run() {
    const head = await retry(() => source.head(), 3, retryDelayMs);
    let from = cursor === null ? startBlock : cursor - reorgDepth;
    if (from < startBlock) from = startBlock;
    const fresh: T[] = [];
    for (let a = from; a <= head; a += chunk + 1n) {
      const to = a + chunk < head ? a + chunk : head;
      fresh.push(...(await retry(() => source.events(a, to), 3, retryDelayMs)));
    }
    // Commit only after every read succeeded.
    for (const [id, event] of store) if (event.blockNumber >= from) store.delete(id);
    for (const event of fresh) store.set(event.id, event);
    cursor = head;
  }

  return {
    sync: () => (running ??= run().finally(() => { running = null; })),
    list: () => [...store.values()].sort((a, b) => Number(b.blockNumber - a.blockNumber)),
    head: () => cursor,
  };
}
