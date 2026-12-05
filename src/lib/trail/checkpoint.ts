import type { KeyValueStore } from './trailStorage';
import {
  isUsableForDistance,
  TrailPoint,
  TrailSession,
  TrailTrack,
} from './trail';
import { decodeSession, encodeSession } from './trailStorage';

/**
 * The route being recorded right now, saved every few seconds so a crash,
 * a force-quit or leaving the survey does not lose the walk. It is kept apart
 * from the saved-sessions index, so a half-finished walk is never uploaded.
 */
export const CHECKPOINT_STORAGE_KEY = 'trail-session-in-progress';

export async function saveCheckpoint(
  store: KeyValueStore,
  session: TrailSession,
): Promise<void> {
  await store.setItem(CHECKPOINT_STORAGE_KEY, encodeSession(session));
}

export async function loadCheckpoint(
  store: KeyValueStore,
): Promise<TrailSession | null> {
  return decodeSession(await store.getItem(CHECKPOINT_STORAGE_KEY));
}

export async function clearCheckpoint(store: KeyValueStore): Promise<void> {
  await store.removeItem(CHECKPOINT_STORAGE_KEY);
}

/**
 * A track that carries on from saved points. Distance resumes from the last
 * accurate fix, so the next fix adds the straight line from where the
 * recording left off.
 */
export function trackFromPoints(points: TrailPoint[]): TrailTrack {
  const lastTravelPoint =
    [...points].reverse().find(isUsableForDistance) ?? null;
  return { lastTravelPoint, points: [...points] };
}

/**
 * The barometer restarts at 0 when recording resumes. Adding this to new
 * readings keeps the height series continuous with the saved points.
 */
export function relativeAltitudeOffset(points: TrailPoint[]): number {
  for (let index = points.length - 1; index >= 0; index -= 1) {
    const value = points[index].relativeAltitude;
    if (value !== null) return value;
  }
  return 0;
}

/** A finished session from recorded points, or null if nothing was recorded. */
export function sessionFromPoints(
  points: TrailPoint[],
  recordedAt: string,
  endedAt: string,
  surveyId: string | null,
): TrailSession | null {
  if (points.length === 0) return null;
  return {
    endedAt,
    levelReadings: [],
    points,
    recordedAt,
    surveyId,
    // Distance never decreases along the track
    totalDistanceMeters: points.at(-1)?.cumulativeDistanceMeters ?? 0,
  };
}
