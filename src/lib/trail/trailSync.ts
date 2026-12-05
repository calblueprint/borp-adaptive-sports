import { TrailSession } from '@/lib/trail/trail';
import {
  KeyValueStore,
  loadTrailSession,
  loadTrailSessionIndex,
  markTrailSessionSynced,
  TrailSessionSummary,
} from '@/lib/trail/trailStorage';

const DEVICE_ID_STORAGE_KEY = 'trail-device-id';

/** Uploads one session. Must be safe to call again for the same session. */
export type TrailUploader = (
  session: TrailSession,
  ids: { deviceId: string; deviceSessionId: string },
) => Promise<void>;

export type SyncResult = {
  /** The error from the first failed upload, if one failed. */
  error: Error | null;
  index: TrailSessionSummary[];
  uploaded: number;
};

function randomHex(bytes: number) {
  let hex = '';
  for (let i = 0; i < bytes; i += 1)
    hex += Math.floor(Math.random() * 256)
      .toString(16)
      .padStart(2, '0');
  return hex;
}

/**
 * A random id for this install, so session ids (start timestamps) from two
 * phones cannot collide in the shared table. It identifies nobody.
 */
export async function getDeviceId(store: KeyValueStore) {
  const existing = await store.getItem(DEVICE_ID_STORAGE_KEY);
  if (existing) return existing;
  const created = randomHex(16);
  await store.setItem(DEVICE_ID_STORAGE_KEY, created);
  return created;
}

/**
 * Uploads every saved session that has not been uploaded yet, oldest first.
 * A failed upload is left for the next attempt and the rest are still tried,
 * so one route that keeps failing can't hold back the others. The local
 * copy is never touched. Returns the first error, if any upload failed.
 */
export async function syncTrailSessions(
  store: KeyValueStore,
  upload: TrailUploader,
  now: () => string = () => new Date().toISOString(),
): Promise<SyncResult> {
  let index = await loadTrailSessionIndex(store);
  const pending = index.filter(entry => !entry.syncedAt).reverse();
  if (pending.length === 0) return { error: null, index, uploaded: 0 };

  const deviceId = await getDeviceId(store);
  let uploaded = 0;
  let firstError: Error | null = null;
  for (const entry of pending) {
    const session = await loadTrailSession(store, entry.id);
    if (!session) continue;
    try {
      await upload(session, { deviceId, deviceSessionId: entry.id });
    } catch (error) {
      firstError ??= error instanceof Error ? error : new Error(String(error));
      continue;
    }
    index = await markTrailSessionSynced(store, entry.id, now());
    uploaded += 1;
  }
  return { error: firstError, index, uploaded };
}
