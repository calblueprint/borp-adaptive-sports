import type { TrailSession } from '@/lib/trail/trail';
import { MemoryStore, sessionFrom, walk } from '@/lib/trail/testFixtures';
import {
  backfillRoutePreviews,
  loadTrailSessionIndex,
  saveTrailSession,
  sessionId,
  TRAIL_INDEX_STORAGE_KEY,
} from '@/lib/trail/trailStorage';
import {
  getDeviceId,
  syncTrailSessions,
  TrailUploader,
} from '@/lib/trail/trailSync';

const HOUR_MS = 3_600_000;
const BASE_MS = Date.parse('2026-10-01T16:00:00.000Z');

function sessionAt(hour: number) {
  return sessionFrom(
    walk({ lengthMeters: 20, startMs: BASE_MS + hour * HOUR_MS }),
  );
}

describe('syncTrailSessions', () => {
  it('uploads pending sessions oldest first, once', async () => {
    const store = new MemoryStore();
    await saveTrailSession(store, sessionAt(0));
    await saveTrailSession(store, sessionAt(1));
    const uploaded: string[] = [];
    const upload: TrailUploader = async (session, ids) => {
      uploaded.push(ids.deviceSessionId);
      expect(session.points.length).toBeGreaterThan(0);
    };

    const first = await syncTrailSessions(store, upload, () => 'now');
    expect(first.uploaded).toBe(2);
    expect(first.error).toBeNull();
    expect(uploaded).toEqual([String(BASE_MS), String(BASE_MS + HOUR_MS)]);
    expect(first.index.every(entry => entry.syncedAt === 'now')).toBe(true);

    const second = await syncTrailSessions(store, upload);
    expect(second.uploaded).toBe(0);
    expect(uploaded).toHaveLength(2);
  });

  it('leaves failed uploads for later and retries them', async () => {
    const store = new MemoryStore();
    await saveTrailSession(store, sessionAt(0));
    await saveTrailSession(store, sessionAt(1));
    let online = false;
    const upload: TrailUploader = async () => {
      if (!online) throw new Error('Network request failed');
    };

    const offline = await syncTrailSessions(store, upload);
    expect(offline.uploaded).toBe(0);
    expect(offline.error?.message).toBe('Network request failed');
    expect(offline.index.some(entry => entry.syncedAt)).toBe(false);

    online = true;
    const retry = await syncTrailSessions(store, upload);
    expect(retry.uploaded).toBe(2);
  });

  it('still uploads the others when one session keeps failing', async () => {
    const store = new MemoryStore();
    const broken = sessionAt(0);
    await saveTrailSession(store, broken);
    await saveTrailSession(store, sessionAt(1));
    const upload: TrailUploader = async (session: TrailSession) => {
      if (session.recordedAt === broken.recordedAt) throw new Error('rejected');
    };

    const result = await syncTrailSessions(store, upload);
    expect(result.uploaded).toBe(1);
    expect(result.error?.message).toBe('rejected');
    expect(result.index.find(e => e.id === sessionId(broken))?.syncedAt).toBe(
      undefined,
    );
    expect(result.index.filter(e => e.syncedAt)).toHaveLength(1);
  });

  it('uses one device id per install', async () => {
    const store = new MemoryStore();
    const id = await getDeviceId(store);
    expect(id).toMatch(/^[0-9a-f]{32}$/);
    expect(await getDeviceId(store)).toBe(id);
  });

  it('keeps the upload record when a session is saved again unchanged', async () => {
    const store = new MemoryStore();
    const session = sessionAt(0);
    await saveTrailSession(store, session);
    await syncTrailSessions(
      store,
      async () => {},
      () => 'then',
    );
    const index = await saveTrailSession(store, session);
    expect(index[0].syncedAt).toBe('then');
  });
});

describe('backfillRoutePreviews', () => {
  it('adds previews to sessions saved before previews existed', async () => {
    const store = new MemoryStore();
    await saveTrailSession(store, sessionAt(0));
    const index = await loadTrailSessionIndex(store);
    const withoutRoute = index.map(entry => {
      const copy = { ...entry };
      delete copy.route;
      return copy;
    });
    await store.setItem(TRAIL_INDEX_STORAGE_KEY, JSON.stringify(withoutRoute));

    const backfilled = await backfillRoutePreviews(store);
    expect(backfilled[0].route!.length).toBeGreaterThan(1);
    expect((await loadTrailSessionIndex(store))[0].route).toEqual(
      backfilled[0].route,
    );
  });
});
