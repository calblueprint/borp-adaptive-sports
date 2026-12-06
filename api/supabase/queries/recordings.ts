import type { LocalRecording } from '@/lib/recordings';
import type { TablesInsert } from '../database.types';
import { File } from 'expo-file-system';
import supabase from '../client';

const RECORDINGS_BUCKET = 'recordings';
const RECORDING_MIME_TYPE = 'audio/mp4';

export async function uploadSurveyRecordings(
  surveyId: string,
  recordings: Record<string, LocalRecording[]>,
) {
  const bucket = supabase.storage.from(RECORDINGS_BUCKET);
  const rows: TablesInsert<'recordings'>[] = [];

  for (const [section, clips] of Object.entries(recordings)) {
    for (const clip of clips) {
      const path = `${surveyId}/${clip.id}.m4a`;
      try {
        const body = await new File(clip.uri).arrayBuffer();
        if (body.byteLength === 0) throw new Error('The recording is empty.');
        const { error } = await bucket.upload(path, body, {
          contentType: RECORDING_MIME_TYPE,
        });
        if (error) throw error;
      } catch {
        const existing = await bucket.exists(path).catch(() => null);
        if (!existing?.data) {
          throw new Error(`Could not upload the voice notes for ${section}.`);
        }
      }
      rows.push({
        id: clip.id,
        survey_id: surveyId,
        section,
        storage_path: path,
        duration_ms: clip.durationMs,
        mime_type: RECORDING_MIME_TYPE,
      });
    }
  }

  if (rows.length === 0) return;
  const { error } = await supabase
    .from('recordings')
    .upsert(rows, { onConflict: 'id', ignoreDuplicates: true });
  if (error) throw new Error('Could not save the voice notes.');
}

export async function fetchSurveyRecordings(surveyId: string) {
  const { data, error } = await supabase
    .from('recordings')
    .select('id, section, duration_ms, storage_path')
    .eq('survey_id', surveyId)
    .order('created_at')
    .order('id');
  if (error) throw error;
  return data;
}

export async function getRecordingPlaybackUri(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(RECORDINGS_BUCKET)
    .createSignedUrl(path, 300);
  if (error) throw error;
  return data.signedUrl;
}
