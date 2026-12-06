import { useCallback, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import TextLink from '@/components/TextLink/TextLink';
import RecordingList from '@/components/VoiceRecorder/RecordingList';
import {
  fetchSurveyRecordings,
  getRecordingPlaybackUri,
} from '~/api/supabase/queries/recordings';
import styles from './styles';

export default function SavedRecordings({ surveyId }: { surveyId: string }) {
  const [clips, setClips] = useState<
    Awaited<ReturnType<typeof fetchSurveyRecordings>> | 'error' | null
  >(null);
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setClips(null);
      fetchSurveyRecordings(surveyId)
        .then(found => {
          if (active) setClips(found);
        })
        .catch(() => {
          if (active) setClips('error');
        });
      return () => {
        active = false;
      };
    }, [surveyId, attempt]),
  );

  if (clips === 'error') {
    return (
      <View style={styles.voiceNotes}>
        <Text style={styles.error} accessibilityRole="alert">
          Could not load voice notes.
        </Text>
        <TextLink
          text="Try again"
          onPress={() => setAttempt(value => value + 1)}
        />
      </View>
    );
  }

  if (!clips)
    return <ActivityIndicator accessibilityLabel="Loading voice notes" />;
  if (clips.length === 0)
    return <Text style={styles.meta}>No voice notes.</Text>;

  return (
    <RecordingList
      clips={clips.map((clip, index) => ({
        id: clip.id,
        label: `${clip.section} · Voice note ${index + 1}`,
        durationMs: clip.duration_ms,
        getUri: () => getRecordingPlaybackUri(clip.storage_path),
      }))}
    />
  );
}
