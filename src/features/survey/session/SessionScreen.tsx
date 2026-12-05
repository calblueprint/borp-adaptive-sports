import type { LocalPhoto } from '@/lib/photos';
import type { SlopeMeasurement, WidthMeasurement } from '@/lib/trail/measure';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';
import BackButton from '@/components/BackButton/BackButton';
import Button from '@/components/Button/Button';
import PhotoPicker from '@/components/PhotoPicker/PhotoPicker';
import TextLink from '@/components/TextLink/TextLink';
import { PIN_TYPES, pinTypeLabel } from '@/lib/survey';
import { formatDistanceIn } from '@/lib/trail/measure';
import colors from '@/styles/colors';
import { uploadSurveyPhotos } from '~/api/supabase/queries/photos';
import {
  addSurveyItem,
  getSurveyItems,
  getTrailheadWidth,
  saveTrailheadWidth,
  SurveyItem,
} from '~/api/supabase/queries/surveys';
import SlopeTool from '../measure/SlopeTool';
import WidthTool from '../measure/WidthTool';
import PinRow from '../PinRow/PinRow';
import RecordingBar from '../recording/RecordingBar';
import { useSurvey } from '../SurveyProvider';
import styles from './styles';

// Only one tool uses the motion sensor or camera at a time
type Tool = 'trailhead' | 'slope' | 'width' | null;

// Pin types that open a measuring tool when picked
const SLOPE_TYPES = new Set(['steep_stretch', 'tilted_path']);
const WIDTH_TYPES = new Set(['narrow_spot']);

export default function SessionScreen() {
  const router = useRouter();
  const { surveyId, recorder } = useSurvey();
  const [tool, setTool] = useState<Tool>(null);
  const [slope, setSlope] = useState<SlopeMeasurement | null>(null);
  const [width, setWidth] = useState<WidthMeasurement | null>(null);
  const [trailhead, setTrailhead] = useState<WidthMeasurement | null>(null);
  const [trailheadLoaded, setTrailheadLoaded] = useState(false);
  const [trailheadSaving, setTrailheadSaving] = useState(false);
  const [trailheadError, setTrailheadError] = useState('');
  const [finishing, setFinishing] = useState(false);
  const [type, setType] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [items, setItems] = useState<SurveyItem[] | null>(null);
  const [photoCounts, setPhotoCounts] = useState<Record<string, number>>({});
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // A resumed draft may already have pins
  useEffect(() => {
    if (!surveyId) return;
    let active = true;
    getSurveyItems(surveyId)
      .then(found => active && setItems(found))
      .catch(() => active && setItems([]));
    return () => {
      active = false;
    };
  }, [surveyId]);

  // Starting the session starts the GPS route; it runs until Finish. Does
  // nothing if it's already recording this survey or already finished it.
  const { start: startRecording } = recorder;
  useEffect(() => {
    if (surveyId) void startRecording(surveyId);
    // start is safe to call again; only a new survey restarts it
  }, [surveyId]);

  // A resumed draft may already have its trailhead width
  useEffect(() => {
    if (!surveyId) return;
    let active = true;
    getTrailheadWidth(surveyId)
      .then(found => {
        if (!active) return;
        if (found)
          setTrailhead({
            meters: found.meters,
            method: found.method === 'camera' ? 'camera' : 'manual',
          });
        else setTool(current => current ?? 'trailhead');
      })
      .catch(() => {})
      .finally(() => active && setTrailheadLoaded(true));
    return () => {
      active = false;
    };
  }, [surveyId]);

  const handleTrailhead = useCallback(
    async (value: WidthMeasurement | null) => {
      if (!surveyId) return;
      setTrailheadError('');
      // "Measure again": keep the saved width until a new one is saved
      if (!value) {
        setTool('trailhead');
        return;
      }
      setTrailheadSaving(true);
      try {
        await saveTrailheadWidth(surveyId, value);
        setTrailhead(value);
        setTool(null);
      } catch (e) {
        setTrailheadError(
          e instanceof Error ? e.message : 'Could not save the width.',
        );
      } finally {
        setTrailheadSaving(false);
      }
    },
    [surveyId],
  );

  // A new reading closes the tool (freeing the sensor and camera); "Measure
  // again" reopens it and keeps the old reading until a new one is taken
  const handleSlope = useCallback((value: SlopeMeasurement | null) => {
    if (value) setSlope(value);
    setTool(value ? null : 'slope');
  }, []);

  const handleWidth = useCallback((value: WidthMeasurement | null) => {
    if (value) setWidth(value);
    setTool(value ? null : 'width');
  }, []);

  const pickType = (value: string) => {
    setType(value);
    if (SLOPE_TYPES.has(value) && !slope) setTool('slope');
    else if (WIDTH_TYPES.has(value) && !width) setTool('width');
  };

  const pinNumber = (items?.length ?? 0) + 1;
  const isFinished = recorder.status === 'finished';

  const handleAddItem = async () => {
    if (!surveyId || !type) return;
    setAdding(true);
    setMessage('');
    setError('');
    try {
      const item = await addSurveyItem(surveyId, {
        type,
        notes,
        spot: recorder.currentSpot(),
        slope,
        width,
      });
      setItems(prev => [...(prev ?? []), item]);

      let photoNote = '';
      if (photos.length > 0) {
        const failed = await uploadSurveyPhotos(surveyId, photos, item.id);
        const uploaded = photos.length - failed;
        setPhotoCounts(prev => ({ ...prev, [item.id]: uploaded }));
        photoNote =
          failed > 0
            ? ` ${failed} of ${photos.length} photos couldn’t be uploaded.`
            : ` with ${uploaded} ${uploaded === 1 ? 'photo' : 'photos'}`;
      }

      setMessage(`Pin ${pinNumber} saved: ${pinTypeLabel(type)}${photoNote}`);
      setType(null);
      setNotes('');
      setPhotos([]);
      setSlope(null);
      setWidth(null);
      setTool(current =>
        current === 'slope' || current === 'width' ? null : current,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save pin.');
    } finally {
      setAdding(false);
    }
  };

  const finishSession = async () => {
    setFinishing(true);
    try {
      await recorder.finish();
      router.push('/survey/review');
    } finally {
      setFinishing(false);
    }
  };

  const handleFinish = () => {
    // Back from review after finishing: the route is already saved
    if (isFinished) {
      router.push('/survey/review');
      return;
    }
    const missing = trailhead
      ? ''
      : ' The trailhead width hasn’t been measured.';
    Alert.alert(
      'Finish the session?',
      `GPS recording stops and the route is saved.${missing}`,
      [
        { text: 'Keep going', style: 'cancel' },
        { text: 'Finish', onPress: () => void finishSession() },
      ],
    );
  };

  // Only reachable through a bad link; a session always starts from the form
  if (!surveyId) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          <BackButton />
          <Text style={styles.title} accessibilityRole="header">
            No session in progress
          </Text>
          <Link href="/" replace>
            Choose a site
          </Link>
        </View>
      </SafeAreaView>
    );
  }

  const spot = recorder.isRecording ? recorder.currentSpot() : null;
  const pinSubtitle = spot
    ? `Pin ${pinNumber} · ${formatDistanceIn(spot.distanceMeters)}`
    : `Pin ${pinNumber}`;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <BackButton />

        <RecordingBar
          recorder={recorder}
          onRetry={() => void recorder.start(surveyId)}
        />

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Trailhead width
          </Text>
          {!trailheadLoaded ? (
            <ActivityIndicator accessibilityLabel="Loading trailhead width" />
          ) : tool === 'trailhead' || trailhead ? (
            <WidthTool
              title="How wide is the trail at the start?"
              value={tool === 'trailhead' ? null : trailhead}
              onChange={value => void handleTrailhead(value)}
              disabled={trailheadSaving}
            />
          ) : (
            <TextLink
              text="Measure trailhead width"
              onPress={() => setTool('trailhead')}
            />
          )}
          {tool === 'trailhead' && trailhead && (
            <TextLink
              text="Keep the saved width"
              onPress={() => setTool(null)}
            />
          )}
          {trailheadSaving && <Text style={styles.subtitle}>Saving…</Text>}
          {trailheadError !== '' && (
            <Text style={styles.error}>{trailheadError}</Text>
          )}
        </View>

        <View style={styles.heading}>
          <Text style={styles.subtitle}>Trail session</Text>
          <Text style={styles.title} accessibilityRole="header">
            What’s here?
          </Text>
          <Text style={styles.subtitle}>{pinSubtitle}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Type
          </Text>
          <View style={styles.chips}>
            {PIN_TYPES.map(t => {
              const selected = type === t.value;
              return (
                <Pressable
                  key={t.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected, disabled: adding }}
                  disabled={adding}
                  onPress={() => pickType(t.value)}
                  style={({ pressed }) => [
                    styles.chip,
                    selected && styles.chipSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Slope (optional)
          </Text>
          {tool === 'slope' || slope ? (
            <SlopeTool
              value={tool === 'slope' ? null : slope}
              onChange={handleSlope}
              disabled={adding}
            />
          ) : (
            <TextLink text="Measure slope" onPress={() => setTool('slope')} />
          )}
          {tool === 'slope' && (
            <TextLink
              text={slope ? 'Keep the saved slope' : 'Couldn’t measure'}
              onPress={() => setTool(null)}
            />
          )}
          {tool !== 'slope' && slope && (
            <TextLink
              text="Remove slope"
              onPress={() => setSlope(null)}
              disabled={adding}
            />
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Width (optional)
          </Text>
          {tool === 'width' || width ? (
            <WidthTool
              title="How wide is the trail here?"
              value={tool === 'width' ? null : width}
              onChange={handleWidth}
              disabled={adding}
            />
          ) : (
            <TextLink text="Measure width" onPress={() => setTool('width')} />
          )}
          {tool === 'width' && (
            <TextLink
              text={width ? 'Keep the saved width' : 'Couldn’t measure'}
              onPress={() => setTool(null)}
            />
          )}
          {tool !== 'width' && width && (
            <TextLink
              text="Remove width"
              onPress={() => setWidth(null)}
              disabled={adding}
            />
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Notes
          </Text>
          <TextInput
            style={styles.notes}
            placeholder="Optional"
            placeholderTextColor={colors.textTertiary}
            value={notes}
            onChangeText={setNotes}
            editable={!adding}
            multiline
            accessibilityLabel="Notes, optional"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Photos
          </Text>
          <PhotoPicker photos={photos} onChange={setPhotos} disabled={adding} />
        </View>

        <View style={styles.addPin}>
          <Button
            text={adding ? 'Saving pin…' : 'Add pin'}
            icon={adding && <ActivityIndicator color={colors.white} />}
            onPress={() => void handleAddItem()}
            disabled={adding || !type}
          />
          {message !== '' && (
            <Text style={styles.success} accessibilityLiveRegion="polite">
              {message}
            </Text>
          )}
          {error !== '' && <Text style={styles.error}>{error}</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Pins this session
          </Text>
          {items === null ? (
            <ActivityIndicator
              style={styles.loading}
              accessibilityLabel="Loading pins"
            />
          ) : items.length === 0 ? (
            <Text style={styles.empty}>No pins yet.</Text>
          ) : (
            items.map((item, i) => (
              <PinRow
                key={item.id}
                item={item}
                number={i + 1}
                photoCount={photoCounts[item.id]}
              />
            ))
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          text={finishing ? 'Saving route…' : 'Finish'}
          icon={finishing && <ActivityIndicator />}
          variant="secondary"
          onPress={handleFinish}
          disabled={adding || finishing || trailheadSaving}
          style={styles.finishButton}
        />
      </View>
    </SafeAreaView>
  );
}
