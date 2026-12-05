import { gzip, ungzip } from 'pako';
import { TrailSession } from '@/lib/trail/trail';
import { decodeSession, encodeSession } from '@/lib/trail/trailStorage';

/**
 * A session's full track as a gzipped file, in the same compact JSON the
 * phone stores. GPS JSON repeats itself heavily, so it shrinks several times.
 */
export function gzipTrack(session: TrailSession): Uint8Array {
  return gzip(encodeSession(session));
}

/** Reads a gzipped track, or null if the file is damaged or not a track. */
export function gunzipTrack(bytes: Uint8Array): TrailSession | null {
  let json: string;
  try {
    json = ungzip(bytes, { to: 'string' });
  } catch {
    return null;
  }
  return decodeSession(json);
}
