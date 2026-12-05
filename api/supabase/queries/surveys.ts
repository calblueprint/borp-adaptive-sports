import type { SurveyAnswersRow } from '@/lib/survey';
import supabase from '../client';

// Creates the survey as a draft once the pre-survey is finished and
// returns its id, so session items (survey_items) can link to it
export async function saveDraftSurvey(
  row: SurveyAnswersRow,
  userId: string,
  siteId: string,
): Promise<string> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('surveys')
    .insert({
      ...row,
      site_id: siteId,
      surveyor_id: userId,
      status: 'draft',
      version: 0,
      created_at: now,
      updated_at: now,
    })
    .select('id')
    .single();
  if (error) throw new Error(`Error saving draft: ${error.message}`);
  return data.id;
}

// The user's most recent unsent draft for this site, if any, so an
// abandoned session can be picked back up instead of starting a new row
export async function findDraftSurvey(
  userId: string,
  siteId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from('surveys')
    .select('id')
    .eq('surveyor_id', userId)
    .eq('site_id', siteId)
    .eq('status', 'draft')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Error finding draft: ${error.message}`);
  return data?.id ?? null;
}

// finalizes the existing draft instead of inserting a second row.
// Only matches drafts, so an already-sent survey can't be overwritten.
export async function submitSurvey(
  row: SurveyAnswersRow,
  surveyId: string,
): Promise<void> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('surveys')
    .update({
      ...row,
      status: 'submitted',
      updated_at: now,
      submitted_at: now,
    })
    .eq('id', surveyId)
    .eq('status', 'draft')
    .select('id')
    .maybeSingle();
  if (error) throw new Error(`Error submitting survey: ${error.message}`);
  // No row means it was already sent (or RLS blocked the update)
  if (!data) {
    throw new Error("This survey couldn't be sent. It may already be sent.");
  }
}

export type SurveyItem = {
  id: string;
  type: string;
  notes: string | null;
  item_order: number;
  lat: number | null;
  lng: number | null;
  distance_m: number | null;
  running_slope_percent: number | null;
  cross_slope_percent: number | null;
  width_m: number | null;
  width_method: string | null;
};

const ITEM_COLUMNS =
  'id, type, notes, item_order, lat, lng, distance_m, running_slope_percent, cross_slope_percent, width_m, width_method';

export async function getSurveyItems(surveyId: string): Promise<SurveyItem[]> {
  const { data, error } = await supabase
    .from('survey_items')
    .select(ITEM_COLUMNS)
    .eq('survey_id', surveyId)
    .order('item_order', { ascending: true });
  if (error) throw new Error(`Error loading pins: ${error.message}`);
  return data;
}

// Where the pin was dropped and what was measured there. Every field is
// optional: no GPS fix yet, or the surveyor skipped a measurement.
export type NewSurveyItem = {
  type: string;
  notes: string;
  spot: { latitude: number; longitude: number; distanceMeters: number } | null;
  slope: { runningSlopePercent: number; crossSlopePercent: number } | null;
  width: { meters: number; method: 'camera' | 'manual' } | null;
};

export async function addSurveyItem(
  surveyId: string,
  item: NewSurveyItem,
): Promise<SurveyItem> {
  const { data: latest, error: orderError } = await supabase
    .from('survey_items')
    .select('item_order')
    .eq('survey_id', surveyId)
    .order('item_order', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (orderError) {
    throw new Error(`Error finding pin order: ${orderError.message}`);
  }

  const { data, error } = await supabase
    .from('survey_items')
    .insert({
      survey_id: surveyId,
      type: item.type,
      item_order: (latest?.item_order ?? -1) + 1,
      lat: item.spot?.latitude ?? null,
      lng: item.spot?.longitude ?? null,
      distance_m: item.spot?.distanceMeters ?? null,
      running_slope_percent: item.slope?.runningSlopePercent ?? null,
      cross_slope_percent: item.slope?.crossSlopePercent ?? null,
      width_m: item.width?.meters ?? null,
      width_method: item.width?.method ?? null,
      notes: item.notes.trim() || null,
    })
    .select(ITEM_COLUMNS)
    .single();
  if (error) throw new Error(`Error saving pin: ${error.message}`);
  return data;
}

export type TrailheadWidth = { meters: number; method: string | null };

export async function getTrailheadWidth(
  surveyId: string,
): Promise<TrailheadWidth | null> {
  const { data, error } = await supabase
    .from('surveys')
    .select('trailhead_width_m, trailhead_width_method')
    .eq('id', surveyId)
    .maybeSingle();
  if (error) throw new Error(`Error loading trailhead width: ${error.message}`);
  if (data?.trailhead_width_m == null) return null;
  return {
    meters: data.trailhead_width_m,
    method: data.trailhead_width_method,
  };
}

// Only while the survey is a draft, like submitSurvey
export async function saveTrailheadWidth(
  surveyId: string,
  width: { meters: number; method: 'camera' | 'manual' },
): Promise<void> {
  const { data, error } = await supabase
    .from('surveys')
    .update({
      trailhead_width_m: width.meters,
      trailhead_width_method: width.method,
      updated_at: new Date().toISOString(),
    })
    .eq('id', surveyId)
    .eq('status', 'draft')
    .select('id')
    .maybeSingle();
  if (error) throw new Error(`Error saving trailhead width: ${error.message}`);
  if (!data) throw new Error("The trailhead width couldn't be saved.");
}

export type MySurvey = {
  id: string;
  status: string;
  created_at: string;
  submitted_at: string | null;
  site: { name: string; lat: number; lng: number } | null;
};

export async function fetchMySurveys(userId: string): Promise<MySurvey[]> {
  const { data, error } = await supabase
    .from('surveys')
    .select('id, status, created_at, submitted_at, site:sites(name, lat, lng)')
    .eq('surveyor_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as MySurvey[];
}
