import type { RouteRecorder } from './useRouteRecorder';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import TextLink from '@/components/TextLink/TextLink';
import { formatElapsed, formatLength } from '@/lib/trail/measure';
import styles from './styles';

type RecordingBarProps = {
  recorder: RouteRecorder;
  onRetry: () => void;
};

// What the GPS recorder is doing, at the top of the session screen
export default function RecordingBar({ recorder, onRetry }: RecordingBarProps) {
  const { status, stats, startedAt, error, notice } = recorder;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (status !== 'recording') return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [status]);

  const elapsed = startedAt ? now - Date.parse(startedAt) : 0;

  let line: string;
  if (status === 'starting') line = 'Starting GPS…';
  else if (status === 'recording')
    line =
      stats.pointCount === 0
        ? `Recording ${formatElapsed(elapsed)} · waiting for GPS`
        : `Recording ${formatElapsed(elapsed)} · ${formatLength(stats.distanceMeters)}`;
  else if (status === 'stopping') line = 'Saving route…';
  else if (status === 'finished')
    line = `Route saved · ${formatLength(recorder.result?.totalDistanceMeters ?? 0)}`;
  else line = 'Not recording';

  const weakSignal =
    status === 'recording' &&
    stats.accuracyMeters !== null &&
    (stats.accuracyMeters < 0 || stats.accuracyMeters > 20);

  return (
    <View style={styles.bar} accessibilityLiveRegion="polite">
      <View style={styles.barRow}>
        {status === 'recording' ? (
          <View style={styles.dot} />
        ) : status === 'starting' || status === 'stopping' ? (
          <ActivityIndicator size="small" />
        ) : null}
        <Text style={styles.barText}>{line}</Text>
      </View>
      {weakSignal && (
        <Text style={styles.barNote}>
          Weak GPS signal. Distance pauses until it improves.
        </Text>
      )}
      {notice && <Text style={styles.barNote}>{notice}</Text>}
      {error && (
        <>
          <Text style={styles.barError}>{error}</Text>
          {status === 'idle' && <TextLink text="Try again" onPress={onRetry} />}
        </>
      )}
    </View>
  );
}
