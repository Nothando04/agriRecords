import AsyncStorage from "@react-native-async-storage/async-storage";

export type RecordType = "planting" | "fertilizer" | "pesticide" | "harvest";

const CACHE_KEY = (type: RecordType, farmerId: number) => `cache_${type}_${farmerId}`;
const QUEUE_KEY = "offline_write_queue";

export interface QueuedWrite {
  id: string;
  type: RecordType;
  data: Record<string, unknown>;
  timestamp: number;
}

// ─── Cache reads ─────────────────────────────────────────────────────────────

export async function cacheRecords(type: RecordType, farmerId: number, records: unknown[]) {
  try {
    await AsyncStorage.setItem(CACHE_KEY(type, farmerId), JSON.stringify({ records, cachedAt: Date.now() }));
  } catch {}
}

export async function getCachedRecords(type: RecordType, farmerId: number): Promise<unknown[] | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY(type, farmerId));
    if (!raw) return null;
    const { records } = JSON.parse(raw);
    return records;
  } catch {
    return null;
  }
}

// ─── Offline write queue ──────────────────────────────────────────────────────

export async function enqueueWrite(type: RecordType, data: Record<string, unknown>): Promise<string> {
  const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const existing = await getQueue();
  const entry: QueuedWrite = { id, type, data, timestamp: Date.now() };
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify([...existing, entry]));
  return id;
}

export async function getQueue(): Promise<QueuedWrite[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function removeFromQueue(id: string): Promise<void> {
  const existing = await getQueue();
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(existing.filter((q) => q.id !== id)));
}

export async function clearQueue(): Promise<void> {
  await AsyncStorage.removeItem(QUEUE_KEY);
}

// ─── Sync queue to server ────────────────────────────────────────────────────

export async function flushQueue(
  token: string,
  baseUrl: string,
  onItem?: (item: QueuedWrite, success: boolean) => void
): Promise<number> {
  const queue = await getQueue();
  if (queue.length === 0) return 0;

  let synced = 0;
  for (const item of queue) {
    try {
      const res = await fetch(`${baseUrl}/farmers/${item.type}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(item.data),
      });
      if (res.ok) {
        await removeFromQueue(item.id);
        synced++;
        onItem?.(item, true);
      } else {
        onItem?.(item, false);
      }
    } catch {
      onItem?.(item, false);
    }
  }
  return synced;
}
