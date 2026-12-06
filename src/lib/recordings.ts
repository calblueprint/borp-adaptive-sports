import { File } from 'expo-file-system';

export type LocalRecording = {
  id: string;
  uri: string;
  durationMs: number;
};

export function formatRecordingDuration(durationMs: number): string {
  const seconds = Math.floor(durationMs / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function discardRecordingFile(uri: string) {
  try {
    new File(uri).delete();
  } catch {
    return;
  }
}
