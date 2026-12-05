import type { SlopeMeasurement } from '@/lib/trail/measure';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Button from '@/components/Button/Button';
import TextLink from '@/components/TextLink/TextLink';
import { formatSlope, MAX_SLOPE_PERCENT } from '@/lib/trail/measure';
import styles from './styles';
import { useSlopeLevel } from './useSlopeLevel';

type SlopeToolProps = {
  value: SlopeMeasurement | null;
  onChange: (value: SlopeMeasurement | null) => void;
  disabled?: boolean;
};

// A reading taken this long after the tap uses only fresh samples (the
// level averages the last 1.5 s), so the tap itself doesn't skew it
const FRESH_WINDOW_MS = 1600;
const READ_TIMEOUT_MS = 10_000;

/**
 * Slope at the pin: the phone laid flat on the trail works as a digital
 * level. Tilt along its length is the running slope, across its width the
 * cross slope.
 */
export default function SlopeTool({
  value,
  onChange,
  disabled = false,
}: SlopeToolProps) {
  const level = useSlopeLevel();
  const [readingSince, setReadingSince] = useState<number | null>(null);
  // Why the last "Read slope" didn't save, if it didn't
  const [failure, setFailure] = useState<string | null>(null);
  const { start, stop } = level;
  const measuring = value === null;

  // Motion sensor on only while there's something to measure
  useEffect(() => {
    if (!measuring || disabled) return;
    void start();
    return () => stop();
    // start and stop only touch refs and state setters, so the first
    // render's copies are fine
  }, [measuring, disabled]);

  // Take the first steady, fresh reading after "Read slope"
  useEffect(() => {
    if (readingSince === null) return;
    const reading = level.reading;
    if (reading?.steady && Date.now() - readingSince >= FRESH_WINDOW_MS) {
      setReadingSince(null);
      // The phone counts as flat up to about 45°, which is just over 100%.
      // No trail is that steep, and the database rejects it.
      if (
        reading.runningSlopePercent > MAX_SLOPE_PERCENT ||
        reading.crossSlopePercent > MAX_SLOPE_PERCENT
      ) {
        setFailure(
          'That reads steeper than 100%. Lay the phone flat on the trail surface and try again.',
        );
        return;
      }
      onChange({
        runningSlopePercent: Math.round(reading.runningSlopePercent * 10) / 10,
        crossSlopePercent: Math.round(reading.crossSlopePercent * 10) / 10,
      });
    }
  }, [level.reading, readingSince, onChange]);

  useEffect(() => {
    if (readingSince === null) return;
    const timer = setTimeout(() => {
      setReadingSince(null);
      setFailure(
        'Couldn’t get a steady reading. Set the phone down flat and try again.',
      );
    }, READ_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [readingSince]);

  if (value) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>How steep is it?</Text>
        <Text style={styles.saved} accessibilityLiveRegion="polite">
          {formatSlope(value.runningSlopePercent)} running ·{' '}
          {formatSlope(value.crossSlopePercent)} cross
        </Text>
        <TextLink
          text="Measure again"
          onPress={() => onChange(null)}
          disabled={disabled}
        />
      </View>
    );
  }

  const reading = level.reading;
  const isReading = readingSince !== null;
  const status = isReading
    ? 'Hold still… reading'
    : (failure ?? level.message ?? 'Steady. Tap Read slope.');

  return (
    <View style={styles.card}>
      <Text style={styles.title}>How steep is it?</Text>
      <Text style={styles.body}>
        Lay the phone flat on the trail, screen up, with its top edge pointing
        along the trail.
      </Text>
      <Text style={styles.guideline}>
        Guideline <Text style={styles.guidelineStrong}>5% or less</Text>
      </Text>

      <View
        style={styles.readoutRow}
        accessible
        accessibilityLabel={
          reading
            ? `Running slope ${reading.runningSlopePercent.toFixed(1)} percent, cross slope ${reading.crossSlopePercent.toFixed(1)} percent`
            : 'Waiting for the phone to lie flat'
        }
      >
        <View style={styles.readout}>
          <Text
            style={[styles.readoutValue, !reading && styles.readoutWaiting]}
          >
            {reading ? formatSlope(reading.runningSlopePercent) : '0.0%'}
          </Text>
          <Text style={styles.readoutLabel}>Running slope</Text>
        </View>
        <View style={styles.readout}>
          <Text
            style={[styles.readoutValue, !reading && styles.readoutWaiting]}
          >
            {reading ? formatSlope(reading.crossSlopePercent) : '0.0%'}
          </Text>
          <Text style={styles.readoutLabel}>Cross slope</Text>
        </View>
      </View>
      <Text style={styles.status} accessibilityLiveRegion="polite">
        {status}
      </Text>

      <Button
        text={isReading ? 'Reading…' : 'Read slope'}
        variant="secondary"
        onPress={() => {
          setFailure(null);
          setReadingSince(Date.now());
        }}
        disabled={disabled || isReading || !level.isActive || !reading}
      />
    </View>
  );
}
