import type { LocalRecording } from '@/lib/recordings';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { randomUUID } from 'expo-crypto';
import { File } from 'expo-file-system';
import Button from '@/components/Button/Button';
import Microphone from '@/icons/microphone.svg';
import {
  discardRecordingFile,
  formatRecordingDuration,
} from '@/lib/recordings';
import RecordingList from './RecordingList';
import styles from './styles';

type VoiceRecorderProps = {
  clips: LocalRecording[];
  onChange: (clips: LocalRecording[]) => void;
  onBusyChange: (busy: boolean) => void;
  disabled?: boolean;
};

export default function VoiceRecorder({
  clips,
  onChange,
  onBusyChange,
  disabled = false,
}: VoiceRecorderProps) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder, 250);
  const [phase, setPhase] = useState<
    'idle' | 'starting' | 'recording' | 'stopping'
  >('idle');
  const [error, setError] = useState('');
  const changing = useRef(false);
  const mounted = useRef(false);
  const recordingMode = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (recordingMode.current) {
        void setAudioModeAsync({ allowsRecording: false }).catch(() => {});
      }
    };
  }, []);

  async function start() {
    if (changing.current) return;
    changing.current = true;
    onBusyChange(true);
    setPhase('starting');
    setError('');

    let started = false;
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!mounted.current) return;
      if (!permission.granted) {
        setError('Allow microphone access in Settings to record a voice note.');
        return;
      }

      recordingMode.current = true;
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      if (!mounted.current) return;
      await recorder.prepareToRecordAsync();
      if (!mounted.current) return;
      recorder.record();
      setPhase('recording');
      started = true;
    } catch {
      if (mounted.current) setError('Could not start recording. Try again.');
    } finally {
      if (!started && recordingMode.current) {
        await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
        recordingMode.current = false;
      }
      changing.current = false;
      if (!started && mounted.current) {
        setPhase('idle');
        onBusyChange(false);
      }
    }
  }

  async function stop() {
    if (changing.current) return;
    changing.current = true;
    setPhase('stopping');

    try {
      const beforeStop = recorder.getStatus().durationMillis;
      await recorder.stop();
      if (!mounted.current) return;
      const uri = recorder.uri;
      const durationMs = Math.round(
        Math.max(beforeStop, recorderState.durationMillis),
      );
      if (!uri || durationMs < 1 || new File(uri).size === 0) {
        if (uri) discardRecordingFile(uri);
        setError('The recording was too short. Try again.');
        return;
      }
      onChange([...clips, { id: randomUUID(), uri, durationMs }]);
    } catch {
      if (mounted.current) setError('Could not save the recording. Try again.');
    } finally {
      await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
      recordingMode.current = false;
      changing.current = false;
      if (mounted.current) {
        setPhase('idle');
        onBusyChange(false);
      }
    }
  }

  const recording = phase === 'recording';
  const buttonText = {
    idle: 'Record voice note',
    starting: 'Opening microphone…',
    recording: 'Stop recording',
    stopping: 'Saving recording…',
  }[phase];

  return (
    <View style={styles.group}>
      <Button
        text={buttonText}
        variant="secondary"
        icon={<Microphone width={20} height={20} />}
        disabled={disabled || phase === 'starting' || phase === 'stopping'}
        onPress={() => void (recording ? stop() : start())}
        style={styles.recordButton}
      />
      {recording && (
        <Text style={styles.error}>
          Recording · {formatRecordingDuration(recorderState.durationMillis)}
        </Text>
      )}
      {error !== '' && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      {clips.length > 0 && (
        <RecordingList
          clips={clips.map((clip, index) => ({
            id: clip.id,
            label: `Voice note ${index + 1}`,
            durationMs: clip.durationMs,
            getUri: () => clip.uri,
          }))}
          disabled={disabled || phase !== 'idle'}
          onRemove={id => {
            const clip = clips.find(item => item.id === id);
            if (clip) discardRecordingFile(clip.uri);
            onChange(clips.filter(item => item.id !== id));
          }}
        />
      )}
    </View>
  );
}
