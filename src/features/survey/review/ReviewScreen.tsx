import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, usePreventRemove, useRouter } from 'expo-router';
import BackButton from '@/components/BackButton/BackButton';
import Button from '@/components/Button/Button';
import TextLink from '@/components/TextLink/TextLink';
import { discardRecordingFile } from '@/lib/recordings';
import { toRow } from '@/lib/survey';
import colors from '@/styles/colors';
import { uploadSurveyPhotos } from '~/api/supabase/queries/photos';
import { uploadSurveyRecordings } from '~/api/supabase/queries/recordings';
import {
  getSurveyItems,
  submitSurvey,
  SurveyItem,
} from '~/api/supabase/queries/surveys';
import PinRow from '../PinRow/PinRow';
import { useSurvey } from '../SurveyProvider';
import styles from './styles';

export default function ReviewScreen() {
  const router = useRouter();
  const { answers, photos, recordings, surveyId, siteName } = useSurvey();
  const sendingRef = useRef(false);
  const [sending, setSending] = useState(false);
  const [stage, setStage] = useState<'draft' | 'submitted' | 'done'>('draft');
  const [message, setMessage] = useState('');
  const [items, setItems] = useState<SurveyItem[] | null>(null);
  const [loadError, setLoadError] = useState('');

  usePreventRemove(sending || stage === 'submitted');

  useEffect(() => {
    if (stage !== 'done' || sending) return;
    router.dismissAll();
    router.replace('/survey/sent');
  }, [router, sending, stage]);

  useEffect(() => {
    if (!surveyId) return;
    let active = true;
    getSurveyItems(surveyId)
      .then(found => active && setItems(found))
      .catch(
        (e: unknown) =>
          active &&
          setLoadError(e instanceof Error ? e.message : 'Could not load pins.'),
      );
    return () => {
      active = false;
    };
  }, [surveyId]);

  const finishSending = () => {
    for (const clip of Object.values(recordings).flat()) {
      discardRecordingFile(clip.uri);
    }
    setStage('done');
  };

  const handleSend = async () => {
    if (!surveyId || stage === 'done' || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setMessage('');
    let submitted = stage === 'submitted';
    try {
      if (!submitted) {
        await submitSurvey(toRow(answers), surveyId);
        submitted = true;
        setStage('submitted');

        const allPhotos = Object.values(photos).flat();
        if (allPhotos.length > 0) {
          const failed = await uploadSurveyPhotos(surveyId, allPhotos);
          if (failed > 0)
            Alert.alert(
              'Survey sent',
              `${failed} of ${allPhotos.length} photos couldn’t be uploaded.`,
            );
        }
      }
      await uploadSurveyRecordings(surveyId, recordings);
      finishSending();
    } catch (e) {
      const error = e instanceof Error ? e.message : 'Please try again.';
      setMessage(submitted ? `Survey sent. ${error}` : error);
    } finally {
      setSending(false);
      sendingRef.current = false;
    }
  };

  // Only reachable through a bad link; review always comes after a session
  if (!surveyId) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          <BackButton style={styles.backButton} />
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

  const pinSummary =
    items === null
      ? ' '
      : `${items.length} ${items.length === 1 ? 'pin' : 'pins'}`;
  const sendButtonText = {
    draft: sending ? 'Sending…' : 'Send to BORP',
    submitted: sending ? 'Uploading voice notes…' : 'Retry voice notes',
    done: 'Finishing…',
  }[stage];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        {stage === 'draft' && !sending && (
          <BackButton style={styles.backButton} />
        )}

        <View style={styles.heading}>
          <Text style={styles.title} accessibilityRole="header">
            {siteName ?? 'Trail survey'}
          </Text>
          <Text style={styles.subtitle}>{pinSummary}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Pins
          </Text>
          {loadError !== '' ? (
            <Text style={styles.message}>{loadError}</Text>
          ) : items === null ? (
            <ActivityIndicator
              style={styles.loading}
              accessibilityLabel="Loading pins"
            />
          ) : items.length === 0 ? (
            <Text style={styles.empty}>No pins from this session.</Text>
          ) : (
            items.map((item, i) => (
              <PinRow key={item.id} item={item} number={i + 1} />
            ))
          )}
        </View>

        {stage === 'draft' && (
          <TextLink
            text="Edit pre-survey answers"
            onPress={() => router.dismissAll()}
            disabled={sending}
          />
        )}
      </ScrollView>

      <View style={styles.footer}>
        {message !== '' && (
          <Text style={styles.message} accessibilityRole="alert">
            {message}
          </Text>
        )}
        <Button
          text={sendButtonText}
          icon={sending && <ActivityIndicator color={colors.white} />}
          onPress={() => void handleSend()}
          disabled={sending || stage === 'done' || items === null}
        />
        {stage === 'submitted' && !sending && (
          <TextLink text="Finish without retrying" onPress={finishSending} />
        )}
      </View>
    </SafeAreaView>
  );
}
