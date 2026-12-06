import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio';
import { useFocusEffect } from 'expo-router';
import { formatRecordingDuration } from '@/lib/recordings';
import styles from './styles';

type PlaybackClip = {
  id: string;
  label: string;
  durationMs: number;
  getUri: () => string | Promise<string>;
};

type RecordingListProps = {
  clips: PlaybackClip[];
  disabled?: boolean;
  onRemove?: (id: string) => void;
};

export default function RecordingList({
  clips,
  disabled = false,
  onRemove,
}: RecordingListProps) {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const requestId = useRef(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const stop = useCallback(() => {
    requestId.current += 1;
    player.pause();
    setActiveId(null);
    setLoading(false);
  }, [player]);

  useFocusEffect(useCallback(() => stop, [stop]));

  useEffect(() => {
    if (disabled) stop();
  }, [disabled, stop]);

  async function play(clip: PlaybackClip) {
    const request = ++requestId.current;
    player.pause();
    setActiveId(clip.id);
    setLoading(true);
    setError('');
    try {
      const uri = await clip.getUri();
      if (request !== requestId.current) return;
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
      if (request !== requestId.current) return;
      player.replace(uri);
      player.play();
    } catch {
      if (request === requestId.current) {
        setActiveId(null);
        setError('Could not play this recording. Try again.');
      }
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }

  return (
    <View style={styles.group}>
      {clips.map(clip => {
        const active = activeId === clip.id;
        const action =
          active && (loading || status.playing || status.isBuffering)
            ? 'Stop'
            : 'Play';
        return (
          <View key={clip.id} style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${action} ${clip.label}`}
              disabled={disabled}
              onPress={() => (action === 'Stop' ? stop() : void play(clip))}
              style={({ pressed }) => [
                styles.play,
                pressed && styles.pressed,
                disabled && styles.disabled,
              ]}
            >
              <Text style={styles.label}>{`${action} · ${clip.label}`}</Text>
              <Text style={styles.duration}>
                {formatRecordingDuration(clip.durationMs)}
              </Text>
            </Pressable>
            {onRemove && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${clip.label}`}
                disabled={disabled}
                onPress={() => {
                  if (active) stop();
                  onRemove(clip.id);
                }}
                style={({ pressed }) => [
                  styles.remove,
                  pressed && styles.pressed,
                  disabled && styles.disabled,
                ]}
              >
                <Text style={styles.label}>Remove</Text>
              </Pressable>
            )}
          </View>
        );
      })}
      {(error || (activeId && !loading && status.error)) && (
        <Text style={styles.error} accessibilityRole="alert">
          {error || 'Could not play this recording. Try again.'}
        </Text>
      )}
    </View>
  );
}
