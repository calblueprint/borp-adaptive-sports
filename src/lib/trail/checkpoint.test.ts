import {
  CHECKPOINT_STORAGE_KEY,
  clearCheckpoint,
  loadCheckpoint,
  relativeAltitudeOffset,
  saveCheckpoint,
  sessionFromPoints,
  trackFromPoints,
} from './checkpoint';
import { locationAt, MemoryStore, sessionFrom, walk } from './testFixtures';
import { appendTrailPoint } from './trail';
import { loadTrailSessionIndex } from './trailStorage';

const SURVEY_ID = '7b0d9d3e-5d0f-4c69-9a43-2f1f0d1f6a11';

describe('checkpoint storage', () => {
  it('round-trips a session with its survey id', async () => {
    const store = new MemoryStore();
    const session = {
      ...sessionFrom(walk({ lengthMeters: 30 })),
      surveyId: SURVEY_ID,
    };
    await saveCheckpoint(store, session);
    const loaded = await loadCheckpoint(store);
    expect(loaded?.surveyId).toBe(SURVEY_ID);
    expect(loaded?.points).toHaveLength(session.points.length);
    expect(loaded?.totalDistanceMeters).toBeCloseTo(
      session.totalDistanceMeters,
    );
  });

  it('is kept out of the saved-sessions index, so it is never uploaded', async () => {
    const store = new MemoryStore();
    await saveCheckpoint(store, sessionFrom(walk({ lengthMeters: 10 })));
    expect(await loadTrailSessionIndex(store)).toEqual([]);
  });

  it('clears, and reads a damaged checkpoint as none', async () => {
    const store = new MemoryStore();
    await saveCheckpoint(store, sessionFrom(walk({ lengthMeters: 10 })));
    await clearCheckpoint(store);
    expect(await loadCheckpoint(store)).toBeNull();
    await store.setItem(CHECKPOINT_STORAGE_KEY, '{not json');
    expect(await loadCheckpoint(store)).toBeNull();
  });
});

describe('trackFromPoints', () => {
  it('carries on the distance from the saved points', () => {
    const points = walk({ lengthMeters: 20 });
    const before = points.at(-1)!.cumulativeDistanceMeters;
    const track = trackFromPoints(points);
    const next = appendTrailPoint(
      track,
      locationAt(30, Date.parse(points.at(-1)!.capturedAt) + 10_000),
    );
    expect(next.points.at(-1)!.cumulativeDistanceMeters).toBeCloseTo(
      before + 10,
      0,
    );
  });

  it('does not change the saved points array', () => {
    const points = walk({ lengthMeters: 5 });
    const count = points.length;
    const track = trackFromPoints(points);
    appendTrailPoint(track, locationAt(10, Date.now()));
    expect(points).toHaveLength(count);
  });

  it('starts fresh from no points', () => {
    expect(trackFromPoints([])).toEqual({ lastTravelPoint: null, points: [] });
  });
});

describe('relativeAltitudeOffset', () => {
  it('is the last barometer reading, or 0', () => {
    const points = walk({
      lengthMeters: 5,
      relativeAltitude: distance => distance * 0.1,
    });
    expect(relativeAltitudeOffset(points)).toBeCloseTo(0.5);
    expect(relativeAltitudeOffset(walk({ lengthMeters: 5 }))).toBe(0);
    expect(relativeAltitudeOffset([])).toBe(0);
  });
});

describe('sessionFromPoints', () => {
  it('builds a finished session linked to the survey', () => {
    const points = walk({ lengthMeters: 40 });
    const session = sessionFromPoints(
      points,
      points[0].capturedAt,
      points.at(-1)!.capturedAt,
      SURVEY_ID,
    )!;
    expect(session.surveyId).toBe(SURVEY_ID);
    expect(session.totalDistanceMeters).toBe(
      points.at(-1)!.cumulativeDistanceMeters,
    );
    expect(session.totalDistanceMeters).toBeGreaterThan(30);
    expect(session.levelReadings).toEqual([]);
  });

  it('is null when nothing was recorded', () => {
    expect(sessionFromPoints([], 'a', 'b', SURVEY_ID)).toBeNull();
  });
});
