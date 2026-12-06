import type { ElevationPair } from '@/lib/trail/elevationPreview';
import type { TrailSession } from '@/lib/trail/trail';
import type { TrailUploader } from '@/lib/trail/trailSync';
import { elevationPreview } from '@/lib/trail/elevationPreview';
import { isRoutePairs, RoutePair, routePreview } from '@/lib/trail/route';
import { gzipTrack } from '@/lib/trail/trackFile';
import supabase from '../client';

const TABLE = 'trail_sessions';
// Private Storage bucket holding each session's gzipped full track
export const TRACK_BUCKET = 'trail-tracks';

export function trackPath(deviceId: string, deviceSessionId: string) {
  return `${deviceId}/${deviceSessionId}.json.gz`;
}

// The signed-in user's id. The insert policy requires recorded_by to be it.
async function requireSignIn(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('Sign in to upload the route.');
  return data.session.user.id;
}

/**
 * Uploads a recorded route in two steps: the gzipped full track to Storage,
 * then a small row with the summary, route and elevation previews and the
 * survey it belongs to. The row is written last, so a row always points at a
 * track that exists. Both steps ignore a copy that is already there, so a
 * retry after losing signal is harmless.
 */
export const uploadTrailSession: TrailUploader = async (
  session: TrailSession,
  { deviceId, deviceSessionId },
) => {
  const userId = await requireSignIn();

  const path = trackPath(deviceId, deviceSessionId);
  const bytes = gzipTrack(session);
  const { error: uploadError } = await supabase.storage
    .from(TRACK_BUCKET)
    .upload(
      path,
      bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength,
      ) as ArrayBuffer,
      { contentType: 'application/gzip', upsert: false },
    );
  // A retry after the row insert failed finds the file already uploaded
  const alreadyThere =
    uploadError !== null &&
    (String((uploadError as { statusCode?: unknown }).statusCode) === '409' ||
      (uploadError as { status?: unknown }).status === 409 ||
      /already exists|duplicate/i.test(uploadError.message));
  if (uploadError && !alreadyThere) throw new Error(uploadError.message);

  const elevation = elevationPreview(session.points);
  const { error } = await supabase.from(TABLE).upsert(
    {
      device_id: deviceId,
      device_session_id: deviceSessionId,
      recorded_by: userId,
      survey_id: session.surveyId ?? null,
      elevation_absolute: elevation?.absolute ?? null,
      elevation_gain_m: elevation?.gainMeters ?? null,
      elevation_preview: elevation?.pairs ?? null,
      elevation_source: elevation?.source ?? null,
      ended_at: session.endedAt,
      max_elevation_m: elevation?.maxElevation ?? null,
      point_count: session.points.length,
      recorded_at: session.recordedAt,
      route: routePreview(session.points),
      total_distance_meters: session.totalDistanceMeters,
      track_bytes: bytes.byteLength,
      storage_path: path,
    },
    { ignoreDuplicates: true, onConflict: 'device_id,device_session_id' },
  );
  if (error) throw new Error(error.message);
};

// A route stored in Supabase, without its full track
export type SurveyRoute = {
  id: string;
  recordedAt: string;
  totalDistanceMeters: number;
  route: RoutePair[];
  // Simplified [distance, elevation] profile, or [] with too little data
  elevation: ElevationPair[];
  elevationAbsolute: boolean;
  elevationGainMeters: number | null;
  elevationSource: 'barometer' | 'gps';
};

// The routes recorded for a survey, oldest first (usually just one)
export async function fetchSurveyRoutes(
  surveyId: string,
): Promise<SurveyRoute[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select(
      'id, recorded_at, total_distance_meters, route, elevation_preview, elevation_absolute, elevation_gain_m, elevation_source',
    )
    .eq('survey_id', surveyId)
    .order('recorded_at', { ascending: true });
  if (error) throw new Error(`Error loading the route: ${error.message}`);
  return data.map(row => ({
    id: row.id,
    recordedAt: row.recorded_at,
    totalDistanceMeters: row.total_distance_meters,
    route: isRoutePairs(row.route) ? row.route : [],
    elevation: isRoutePairs(row.elevation_preview) ? row.elevation_preview : [],
    elevationAbsolute: row.elevation_absolute ?? false,
    elevationGainMeters: row.elevation_gain_m,
    elevationSource: row.elevation_source === 'barometer' ? 'barometer' : 'gps',
  }));
}
