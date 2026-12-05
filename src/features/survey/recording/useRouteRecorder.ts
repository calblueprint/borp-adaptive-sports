import type { TrailSession, TrailTrack } from '@/lib/trail/trail';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { Barometer } from 'expo-sensors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  clearCheckpoint,
  loadCheckpoint,
  relativeAltitudeOffset,
  saveCheckpoint,
  sessionFromPoints,
  trackFromPoints,
} from '@/lib/trail/checkpoint';
import {
  appendTrailPoint,
  createTrailTrack,
  isUsableForDistance,
  MAX_TRAIL_POINTS,
} from '@/lib/trail/trail';
import {
  loadTrailSessionIndex,
  saveTrailSession,
  sessionId,
} from '@/lib/trail/trailStorage';
import { syncTrailSessions } from '@/lib/trail/trailSync';
import { uploadTrailSession } from '~/api/supabase/queries/trailSessions';

export type RecorderStatus =
  'idle' | 'starting' | 'recording' | 'stopping' | 'finished';

export type UploadState = 'idle' | 'uploading' | 'uploaded' | 'failed';

// Where the surveyor is now, for pins
export type Spot = {
  latitude: number;
  longitude: number;
  distanceMeters: number;
};

// The live numbers the session screen shows; refreshed about once a second
export type LiveStats = {
  distanceMeters: number;
  pointCount: number;
  // Accuracy of the latest fix in metres, null before the first fix
  accuracyMeters: number | null;
};

const KEEP_AWAKE_TAG = 'trail-session';
const LIVE_UPDATE_INTERVAL_MS = 1000;
const CHECKPOINT_INTERVAL_MS = 10_000;
// A fix older than this is too stale to place a pin with
const MAX_SPOT_AGE_MS = 60_000;

type BarometerSubscription = ReturnType<typeof Barometer.addListener>;

const EMPTY_STATS: LiveStats = {
  distanceMeters: 0,
  pointCount: 0,
  accuracyMeters: null,
};

function errorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

/**
 * Records the surveyor's route for the whole trail session: GPS fixes, with
 * barometric height where the phone has a barometer, from start() until
 * finish(). It lives in the survey's provider, so it keeps recording while
 * the surveyor moves between the session and review screens, and it keeps
 * the screen awake so the phone does not lock and pause the GPS.
 *
 * The walk is checkpointed to the phone every few seconds. finish() saves it
 * with its survey id and uploads it; with no signal the upload is retried the
 * next time a route is finished or retryUpload() is called.
 */
export function useRouteRecorder() {
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [stats, setStats] = useState<LiveStats>(EMPTY_STATS);
  const [usesBarometer, setUsesBarometer] = useState(false);
  const [result, setResult] = useState<TrailSession | null>(null);
  const [upload, setUpload] = useState<UploadState>('idle');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const statusRef = useRef<RecorderStatus>('idle');
  const mountedRef = useRef(true);
  const surveyIdRef = useRef<string | null>(null);
  const trackRef = useRef<TrailTrack>(createTrailTrack());
  const startedAtRef = useRef<string | null>(null);
  // When this run of the GPS began; earlier (cached) fixes are skipped
  const watchStartedAtRef = useRef(0);
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const barometerRef = useRef<BarometerSubscription | null>(null);
  const relativeAltitudeRef = useRef<number | null>(null);
  const altitudeOffsetRef = useRef(0);
  const liveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncingRef = useRef(false);
  const syncAgainRef = useRef(false);
  const resultIdRef = useRef<string | null>(null);

  // Read through a function so TypeScript doesn't keep a narrowed value
  // across the awaits in start()
  const readStatus = () => statusRef.current;

  const updateStatus = (next: RecorderStatus) => {
    statusRef.current = next;
    if (mountedRef.current) setStatus(next);
  };

  const stopSensors = () => {
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
    barometerRef.current?.remove();
    barometerRef.current = null;
    relativeAltitudeRef.current = null;
    if (liveTimerRef.current !== null) clearTimeout(liveTimerRef.current);
    liveTimerRef.current = null;
    void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
  };

  const publishStats = () => {
    liveTimerRef.current = null;
    if (!mountedRef.current) return;
    const { points, lastTravelPoint } = trackRef.current;
    setStats({
      distanceMeters: lastTravelPoint?.cumulativeDistanceMeters ?? 0,
      pointCount: points.length,
      accuracyMeters: points.at(-1)?.horizontalAccuracy ?? null,
    });
  };

  // The walk so far as a session, for checkpoints and finish()
  const currentSession = (endedAt: string) =>
    startedAtRef.current
      ? sessionFromPoints(
          trackRef.current.points,
          startedAtRef.current,
          endedAt,
          surveyIdRef.current,
        )
      : null;

  const checkpoint = async () => {
    if (statusRef.current !== 'recording') return;
    const session = currentSession(new Date().toISOString());
    if (!session) return;
    try {
      await saveCheckpoint(AsyncStorage, session);
    } catch {
      // The next checkpoint tries again; finish() saves the full walk
    }
  };

  const syncToCloud = useCallback(async () => {
    if (syncingRef.current) {
      syncAgainRef.current = true;
      return;
    }
    syncingRef.current = true;
    syncAgainRef.current = false;
    if (mountedRef.current && resultIdRef.current) setUpload('uploading');
    try {
      const outcome = await syncTrailSessions(AsyncStorage, uploadTrailSession);
      const mine = outcome.index.find(
        entry => entry.id === resultIdRef.current,
      );
      if (mountedRef.current && resultIdRef.current) {
        if (mine?.syncedAt) {
          setUpload('uploaded');
          setUploadError(null);
        } else {
          setUpload('failed');
          setUploadError(
            outcome.error?.message ?? 'The route has not been uploaded yet.',
          );
        }
      }
    } catch (e) {
      if (mountedRef.current && resultIdRef.current) {
        setUpload('failed');
        setUploadError(errorText(e, 'Upload failed.'));
      }
    } finally {
      syncingRef.current = false;
    }
    if (syncAgainRef.current && mountedRef.current) void syncToCloud();
  }, []);

  // Checkpoint while recording, and whenever the app goes to the background
  useEffect(() => {
    if (status !== 'recording') return;
    const timer = setInterval(() => void checkpoint(), CHECKPOINT_INTERVAL_MS);
    const appState = AppState.addEventListener('change', next => {
      if (next !== 'active') void checkpoint();
    });
    return () => {
      clearInterval(timer);
      appState.remove();
    };
    // checkpoint only reads refs
  }, [status]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      // Leaving the survey mid-walk: keep what was recorded for next time
      void checkpoint();
      mountedRef.current = false;
      stopSensors();
      statusRef.current = 'idle';
    };
    // Mount and unmount only; both helpers only read refs
  }, []);

  const recordFix = (location: Location.LocationObject) => {
    if (statusRef.current !== 'recording' && statusRef.current !== 'starting')
      return;
    // iOS often hands over its last cached fix first, which can be from
    // wherever the phone last had a signal. Skip fixes from before the start.
    if (location.timestamp < watchStartedAtRef.current - 2000) return;

    const relative =
      relativeAltitudeRef.current === null
        ? null
        : relativeAltitudeRef.current + altitudeOffsetRef.current;
    trackRef.current = appendTrailPoint(trackRef.current, location, relative);

    if (trackRef.current.points.length >= MAX_TRAIL_POINTS) {
      // Keep the route so far; Finish still saves and uploads it
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      setNotice(
        `Recorded the most GPS points one route can hold (${MAX_TRAIL_POINTS.toLocaleString()}). The route so far is kept. Tap Finish when you're done.`,
      );
      void checkpoint();
    }
    if (liveTimerRef.current === null)
      liveTimerRef.current = setTimeout(publishStats, LIVE_UPDATE_INTERVAL_MS);
  };

  const startBarometer = async () => {
    barometerRef.current?.remove();
    barometerRef.current = null;
    relativeAltitudeRef.current = null;
    try {
      if (!(await Barometer.isAvailableAsync())) return false;
    } catch {
      return false;
    }
    // Height relative to when updates began (iPhone CMAltimeter)
    barometerRef.current = Barometer.addListener(({ relativeAltitude }) => {
      relativeAltitudeRef.current = relativeAltitude ?? null;
    });
    return true;
  };

  /**
   * Starts recording the route for this survey. Does nothing if it is
   * already recording it, or has already finished it in this visit. Carries
   * on from a checkpoint of the same survey (an earlier visit, or a crash).
   */
  const start = async (surveyId: string) => {
    const current = statusRef.current;
    if (current === 'starting' || current === 'stopping') return;
    if (surveyIdRef.current === surveyId && current !== 'idle') return;
    if (current === 'recording') {
      // Switching surveys mid-walk: save the old walk first. The checkpoint
      // is picked up below and kept as a finished route for that survey.
      await checkpoint();
      stopSensors();
    }

    surveyIdRef.current = surveyId;
    updateStatus('starting');
    setError(null);
    setNotice(null);
    setResult(null);
    resultIdRef.current = null;
    setUpload('idle');
    setUploadError(null);

    try {
      if (!(await Location.hasServicesEnabledAsync())) {
        throw new Error(
          'Location Services are off. Turn them on in Settings to record the route.',
        );
      }
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        throw new Error(
          'Location access was not allowed, so the route is not being recorded. Allow it in Settings, then tap Try again.',
        );
      }

      // Pick up a walk that was cut short
      let saved: TrailSession | null = null;
      try {
        saved = await loadCheckpoint(AsyncStorage);
      } catch {
        saved = null;
      }
      if (saved && saved.surveyId === surveyId) {
        trackRef.current = trackFromPoints(saved.points);
        startedAtRef.current = saved.recordedAt;
        altitudeOffsetRef.current = relativeAltitudeOffset(saved.points);
      } else {
        if (saved && saved.points.length > 0) {
          // A walk from another survey that was never finished: keep it as
          // a finished route for that survey so it still gets uploaded
          await saveTrailSession(AsyncStorage, saved);
        }
        if (saved) await clearCheckpoint(AsyncStorage);
        trackRef.current = createTrailTrack();
        startedAtRef.current = new Date().toISOString();
        altitudeOffsetRef.current = 0;
      }
      if (mountedRef.current) setStartedAt(startedAtRef.current);
      publishStats();

      watchStartedAtRef.current = Date.now();
      const hasBarometer = await startBarometer();
      if (mountedRef.current) setUsesBarometer(hasBarometer);

      const subscription = await Location.watchPositionAsync(
        {
          // About one fix a second, the most iOS offers. GPS jitter is
          // smoothed out afterwards (lib/trail/elevationProfile.ts).
          // timeInterval only applies on Android.
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 1,
          timeInterval: 1000,
        },
        recordFix,
        reason => {
          if (mountedRef.current)
            setNotice(
              `GPS updates stopped (${reason}). The route so far is kept.`,
            );
        },
      );

      // finish() or unmount may have run while permission was pending
      if (!mountedRef.current || readStatus() !== 'starting') {
        subscription.remove();
        barometerRef.current?.remove();
        barometerRef.current = null;
        return;
      }
      subscriptionRef.current = subscription;
      await activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
      updateStatus('recording');
      if (permission.ios?.accuracy === 'reduced') {
        setNotice(
          'Precise Location is off, so the route will be rough. Turn it on in Settings for this app.',
        );
      }
      void syncToCloud();
    } catch (e) {
      stopSensors();
      startedAtRef.current = null;
      updateStatus('idle');
      if (mountedRef.current)
        setError(errorText(e, 'The route could not be recorded.'));
    }
  };

  /**
   * Stops recording, saves the route on the phone with its survey id, and
   * starts uploading it. Returns the route, or null if nothing was recorded.
   */
  const finish = async (): Promise<TrailSession | null> => {
    const current = statusRef.current;
    if (current === 'finished') return result;
    if (current !== 'recording') {
      // Still asking for permission, or never started: nothing to save
      stopSensors();
      updateStatus('idle');
      return null;
    }

    updateStatus('stopping');
    stopSensors();
    publishStats();
    const session = currentSession(new Date().toISOString());
    if (!session) {
      updateStatus('idle');
      if (mountedRef.current)
        setError(
          'No GPS points were recorded, so there is no route for this session.',
        );
      await clearCheckpoint(AsyncStorage).catch(() => {});
      return null;
    }

    try {
      await saveTrailSession(AsyncStorage, session);
      await clearCheckpoint(AsyncStorage).catch(() => {});
    } catch (e) {
      // The checkpoint is kept, so the walk isn't lost: it's saved and
      // uploaded when the next session starts
      if (mountedRef.current)
        setError(
          `The route couldn't be saved on this phone: ${errorText(e, 'storage error')}.`,
        );
    }
    resultIdRef.current = sessionId(session);
    if (mountedRef.current) {
      setResult(session);
      updateStatus('finished');
    }
    void syncToCloud();
    return session;
  };

  // Where the surveyor is now: the latest accurate, recent fix
  const currentSpot = (): Spot | null => {
    const { points, lastTravelPoint } = trackRef.current;
    for (let index = points.length - 1; index >= 0; index -= 1) {
      const point = points[index];
      if (Date.now() - Date.parse(point.capturedAt) > MAX_SPOT_AGE_MS) break;
      if (!isUsableForDistance(point)) continue;
      return {
        latitude: point.latitude,
        longitude: point.longitude,
        distanceMeters: lastTravelPoint?.cumulativeDistanceMeters ?? 0,
      };
    }
    return null;
  };

  // Whether the finished route is uploaded; refreshes from the local index
  const refreshUploadState = useCallback(async () => {
    const id = resultIdRef.current;
    if (!id) return;
    const index = await loadTrailSessionIndex(AsyncStorage).catch(() => []);
    if (mountedRef.current && index.find(e => e.id === id)?.syncedAt)
      setUpload('uploaded');
  }, []);

  return {
    status,
    isRecording: status === 'recording',
    error,
    notice,
    startedAt,
    stats,
    usesBarometer,
    result,
    upload,
    uploadError,
    start,
    finish,
    currentSpot,
    retryUpload: syncToCloud,
    refreshUploadState,
  };
}

export type RouteRecorder = ReturnType<typeof useRouteRecorder>;
