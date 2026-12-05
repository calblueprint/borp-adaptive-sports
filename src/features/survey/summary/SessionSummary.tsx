import type { RouteSummary } from '@/lib/trail/summary';
import type { SurveyItem } from '~/api/supabase/queries/surveys';
import type { RouteRecorder } from '../recording/useRouteRecorder';
import type { MapPin } from './RouteMap';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import TextLink from '@/components/TextLink/TextLink';
import { pinTypeLabel } from '@/lib/survey';
import {
  formatDistanceIn,
  formatLength,
  formatSlope,
  formatWidth,
} from '@/lib/trail/measure';
import { fromPairs } from '@/lib/trail/route';
import { profileFromPreview, summaryFromSession } from '@/lib/trail/summary';
import { getTrailheadWidth } from '~/api/supabase/queries/surveys';
import { fetchSurveyRoutes } from '~/api/supabase/queries/trailSessions';
import ElevationProfileChart from './ElevationProfileChart';
import RouteMap from './RouteMap';
import styles from './styles';

type SessionSummaryProps = {
  surveyId: string;
  recorder: RouteRecorder;
  // Pins of this survey, or null while they load
  items: SurveyItem[] | null;
};

/**
 * What the session collected: trail length, trailhead width, elevation
 * profile, a map of the route with the pins, and the slope readings. Uses
 * the route recorded on this phone, or the latest one uploaded for this
 * survey (a draft resumed later, or on another phone).
 */
export default function SessionSummary({
  surveyId,
  recorder,
  items,
}: SessionSummaryProps) {
  const { result, upload, uploadError, retryUpload } = recorder;
  const local = useMemo(
    () => (result ? summaryFromSession(result) : null),
    [result],
  );
  const [remote, setRemote] = useState<RouteSummary | null>(null);
  const [remoteCount, setRemoteCount] = useState(0);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [trailheadMeters, setTrailheadMeters] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    getTrailheadWidth(surveyId)
      .then(found => active && setTrailheadMeters(found?.meters ?? null))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [surveyId]);

  useEffect(() => {
    if (local) return;
    let active = true;
    setLoadingRemote(true);
    fetchSurveyRoutes(surveyId)
      .then(routes => {
        if (!active) return;
        setRemoteCount(routes.length);
        const latest = routes.at(-1);
        setRemote(
          latest
            ? {
                lengthMeters: latest.totalDistanceMeters,
                route: fromPairs(latest.route),
                profile: profileFromPreview(
                  latest.elevation,
                  latest.elevationAbsolute,
                  latest.elevationGainMeters,
                  latest.elevationSource,
                ),
              }
            : null,
        );
      })
      .catch(() => active && setRemote(null))
      .finally(() => active && setLoadingRemote(false));
    return () => {
      active = false;
    };
  }, [surveyId, local]);

  const summary = local ?? remote;
  const pins: MapPin[] = (items ?? []).flatMap((item, index) =>
    item.lat !== null && item.lng !== null
      ? [
          {
            id: item.id,
            number: index + 1,
            label: pinTypeLabel(item.type),
            latitude: item.lat,
            longitude: item.lng,
          },
        ]
      : [],
  );
  const slopes = (items ?? [])
    .map((item, index) => ({ item, number: index + 1 }))
    .filter(({ item }) => item.running_slope_percent !== null);

  const uploadLine = !result
    ? null
    : upload === 'uploaded'
      ? 'Route uploaded.'
      : upload === 'uploading'
        ? 'Uploading route…'
        : upload === 'failed'
          ? `Route saved on this phone, not uploaded yet${uploadError ? ` (${uploadError})` : ''}.`
          : null;

  return (
    <View style={styles.summary}>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Trail length</Text>
          <Text style={styles.statValue}>
            {summary ? formatLength(summary.lengthMeters) : 'No route'}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Trailhead width</Text>
          <Text style={styles.statValue}>
            {trailheadMeters !== null
              ? formatWidth(trailheadMeters)
              : 'Not measured'}
          </Text>
        </View>
      </View>

      {uploadLine && <Text style={styles.note}>{uploadLine}</Text>}
      {upload === 'failed' && (
        <TextLink
          text="Try uploading again"
          onPress={() => void retryUpload()}
        />
      )}
      {!local && remoteCount > 1 && (
        <Text style={styles.note}>
          {remoteCount} routes were recorded for this survey. Showing the
          latest.
        </Text>
      )}

      {loadingRemote && !summary ? (
        <ActivityIndicator accessibilityLabel="Loading the route" />
      ) : summary ? (
        <>
          <View style={styles.block}>
            <Text style={styles.blockTitle} accessibilityRole="header">
              Route
            </Text>
            {summary.route.length > 0 ? (
              <RouteMap coordinates={summary.route} pins={pins} />
            ) : (
              <Text style={styles.note}>No accurate GPS fixes to map.</Text>
            )}
          </View>

          <View style={styles.block}>
            <Text style={styles.blockTitle} accessibilityRole="header">
              Elevation
            </Text>
            {summary.profile ? (
              <>
                <Text style={styles.note}>
                  {Math.round(summary.profile.gainMeters)} m climb ·{' '}
                  {summary.profile.source === 'barometer' ? 'barometer' : 'GPS'}{' '}
                  elevation
                </Text>
                <ElevationProfileChart
                  flaggedRanges={[]}
                  profile={summary.profile}
                />
              </>
            ) : (
              <Text style={styles.note}>
                Not enough elevation data to draw a profile.
              </Text>
            )}
          </View>
        </>
      ) : (
        <Text style={styles.note}>
          No GPS route was recorded for this session.
        </Text>
      )}

      <View style={styles.block}>
        <Text style={styles.blockTitle} accessibilityRole="header">
          Slope readings
        </Text>
        {items === null ? (
          <ActivityIndicator accessibilityLabel="Loading slope readings" />
        ) : slopes.length === 0 ? (
          <Text style={styles.note}>No slope readings.</Text>
        ) : (
          slopes.map(({ item, number }) => (
            <Text key={item.id} style={styles.slopeRow}>
              Pin {number}
              {item.distance_m !== null
                ? ` · ${formatDistanceIn(item.distance_m)}`
                : ''}
              {' · '}
              {formatSlope(item.running_slope_percent ?? 0)} running,{' '}
              {formatSlope(item.cross_slope_percent ?? 0)} cross
            </Text>
          ))
        )}
      </View>
    </View>
  );
}
