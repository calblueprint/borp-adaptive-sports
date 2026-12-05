import type { WidthMeasurement, WidthMethod } from '@/lib/trail/measure';
import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Button from '@/components/Button/Button';
import TextLink from '@/components/TextLink/TextLink';
import {
  formatFeetInches,
  formatWidth,
  groundDistanceFromAim,
  isValidWidth,
  METERS_PER_INCH,
  metersFromFeetInches,
  SHALLOW_AIM_DEPRESSION_DEGREES,
} from '@/lib/trail/measure';
import colors from '@/styles/colors';
import styles from './styles';
import { useAim } from './useAim';

type WidthToolProps = {
  title: string;
  value: WidthMeasurement | null;
  onChange: (value: WidthMeasurement | null) => void;
  disabled?: boolean;
};

const PHONE_HEIGHT_STORAGE_KEY = 'width-phone-height-m';
// About chest height for an adult; the surveyor can change it
const DEFAULT_PHONE_HEIGHT_M = 1.2;
const MIN_PHONE_HEIGHT_M = 0.3;
const MAX_PHONE_HEIGHT_M = 2.2;

const inchesText = (meters: number) =>
  String(Math.round(meters / METERS_PER_INCH));

/**
 * Trail width, two ways:
 * - Camera: stand on one edge holding the phone at a known height, put the
 *   crosshair on the far edge where it meets the ground. The angle below the
 *   horizon and the phone's height give the distance across.
 * - Typed: a tape measure reading in feet and inches.
 */
export default function WidthTool({
  title,
  value,
  onChange,
  disabled = false,
}: WidthToolProps) {
  const [method, setMethod] = useState<WidthMethod>('camera');

  if (value) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.saved} accessibilityLiveRegion="polite">
          {formatWidth(value.meters)}
          {value.method === 'camera' ? ' · camera' : ' · measured'}
        </Text>
        <TextLink
          text="Measure again"
          onPress={() => onChange(null)}
          disabled={disabled}
        />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.modes} accessibilityRole="radiogroup">
        {(
          [
            ['camera', 'Aim with camera'],
            ['manual', 'Type a measurement'],
          ] as const
        ).map(([key, label]) => {
          const selected = method === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => setMethod(key)}
              style={({ pressed }) => [
                styles.mode,
                selected && styles.modeSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[styles.modeText, selected && styles.modeTextSelected]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {method === 'camera' ? (
        <CameraWidth onChange={onChange} disabled={disabled} />
      ) : (
        <ManualWidth onChange={onChange} disabled={disabled} />
      )}
    </View>
  );
}

function ManualWidth({
  onChange,
  disabled,
}: {
  onChange: (value: WidthMeasurement) => void;
  disabled: boolean;
}) {
  const [feet, setFeet] = useState('');
  const [inches, setInches] = useState('');
  const meters = metersFromFeetInches(feet, inches);
  const typed = feet.trim() !== '' || inches.trim() !== '';

  return (
    <>
      <Text style={styles.body}>
        Measure straight across the walkable surface, edge to edge.
      </Text>
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          value={feet}
          onChangeText={setFeet}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={colors.textTertiary}
          editable={!disabled}
          accessibilityLabel="Feet"
        />
        <Text style={styles.inputLabel}>ft</Text>
        <TextInput
          style={styles.input}
          value={inches}
          onChangeText={setInches}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={colors.textTertiary}
          editable={!disabled}
          accessibilityLabel="Inches"
        />
        <Text style={styles.inputLabel}>in</Text>
      </View>
      {typed && meters === null && (
        <Text style={styles.warning}>
          Enter a width above 0 and under 98 ft.
        </Text>
      )}
      <Button
        text="Save width"
        variant="secondary"
        onPress={() =>
          meters !== null && onChange({ meters, method: 'manual' })
        }
        disabled={disabled || meters === null}
      />
    </>
  );
}

function CameraWidth({
  onChange,
  disabled,
}: {
  onChange: (value: WidthMeasurement) => void;
  disabled: boolean;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const aim = useAim();
  const { start, stop } = aim;
  const [heightText, setHeightText] = useState(
    inchesText(DEFAULT_PHONE_HEIGHT_M),
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  // A far edge at a shallow angle: shown for the surveyor to confirm
  const [rough, setRough] = useState<number | null>(null);

  // Remember the surveyor's phone height between measurements
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(PHONE_HEIGHT_STORAGE_KEY)
      .then(stored => {
        const meters = stored === null ? NaN : Number(stored);
        if (active && Number.isFinite(meters))
          setHeightText(inchesText(meters));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (disabled) return;
    void start();
    return () => stop();
    // start and stop only touch refs and state setters
  }, [disabled]);

  const heightInches = Number(heightText);
  const heightMeters =
    /^\d+(\.\d+)?$/.test(heightText.trim()) && heightInches > 0
      ? heightInches * METERS_PER_INCH
      : NaN;
  const heightValid =
    heightMeters >= MIN_PHONE_HEIGHT_M && heightMeters <= MAX_PHONE_HEIGHT_M;

  const liveDistance =
    aim.live && heightValid
      ? groundDistanceFromAim(heightMeters, aim.live.elevationDegrees)
      : null;

  const measure = async () => {
    setResult(null);
    setRough(null);
    const elevation = await aim.lock();
    if (elevation === null) return;
    const meters = groundDistanceFromAim(heightMeters, elevation);
    if (meters === null || !isValidWidth(meters)) {
      setResult(
        'That aim doesn’t point at the ground across the trail. Aim lower, at the far edge.',
      );
      return;
    }
    void AsyncStorage.setItem(PHONE_HEIGHT_STORAGE_KEY, String(heightMeters));
    const rounded = Math.round(meters * 100) / 100;
    if (-elevation < SHALLOW_AIM_DEPRESSION_DEGREES) {
      // Far edges at a shallow angle are very sensitive to the aim
      setRough(rounded);
      setResult(
        `About ${formatFeetInches(rounded)}, but that far away the camera reading is rough. A tape measure would be more accurate.`,
      );
      return;
    }
    onChange({ meters: rounded, method: 'camera' });
  };

  if (!permission) return null;
  if (!permission.granted) {
    return (
      <>
        <Text style={styles.body}>
          The camera is used to aim at the far edge of the trail.
        </Text>
        {permission.canAskAgain ? (
          <Button
            text="Allow camera"
            variant="secondary"
            onPress={() => void requestPermission()}
            disabled={disabled}
          />
        ) : (
          <Text style={styles.warning}>
            Camera access is off for this app. Turn it on in Settings, or type a
            measurement instead.
          </Text>
        )}
      </>
    );
  }

  return (
    <>
      <Text style={styles.body}>
        Stand on one edge of the trail and hold the phone over it at the height
        below. Put the crosshair on the far edge where it meets the ground, then
        tap Measure.
      </Text>
      <View style={styles.row}>
        <Text style={styles.inputLabel}>Phone height</Text>
        <TextInput
          style={styles.input}
          value={heightText}
          onChangeText={setHeightText}
          keyboardType="decimal-pad"
          editable={!disabled && !aim.locking}
          accessibilityLabel="Phone height above the ground, in inches"
        />
        <Text style={styles.inputLabel}>in above the ground</Text>
      </View>
      {!heightValid && (
        <Text style={styles.warning}>
          Enter a phone height between 12 and 86 inches.
        </Text>
      )}

      <View style={styles.camera}>
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          active={!disabled}
          onMountError={event => setCameraError(event.message)}
        />
        <View style={styles.crosshair} pointerEvents="none">
          <View style={styles.crosshairH} />
          <View style={styles.crosshairV} />
        </View>
        <View style={styles.cameraReadout} pointerEvents="none">
          <Text style={styles.cameraReadoutText}>
            {liveDistance !== null
              ? `≈ ${formatFeetInches(liveDistance)}`
              : 'Aim at the far edge'}
          </Text>
        </View>
      </View>
      {cameraError && (
        <Text style={styles.warning}>
          The camera couldn’t start: {cameraError}
        </Text>
      )}
      {aim.message && <Text style={styles.warning}>{aim.message}</Text>}
      {result && <Text style={styles.status}>{result}</Text>}
      {rough !== null && (
        <TextLink
          text={`Save ${formatFeetInches(rough)} anyway`}
          onPress={() => onChange({ meters: rough, method: 'camera' })}
          disabled={disabled}
        />
      )}

      <Button
        text={aim.locking ? 'Hold still…' : 'Measure'}
        variant="secondary"
        onPress={() => void measure()}
        disabled={disabled || aim.locking || !aim.isActive || !heightValid}
      />
    </>
  );
}
