import type { Tables } from '~/api/supabase/database.types';
import { formatMiles } from './format';
import { isEmpty, pinTypeLabel, questionList, Target } from './survey';

type Fields = Record<string, string | number | number[]>;

export type WordPressAnswers = {
  site: Fields;
  trails: Fields[];
  restrooms: Fields[];
};

// The body of the website's POST /wp-json/borp/v1/surveys
export type WordPressSurveyPayload = WordPressAnswers & {
  survey_id: string;
  anc_site_id?: number;
  submitted_by?: string;
  surveyed_at?: string;
  note?: string;
  pins?: { type: string; notes?: string }[];
  photos?: { url: string; caption?: string }[];
};

// What the website answers after saving: 201 for a new review copy, 200 when
// an earlier send of the same survey was updated
export type WordPressSubmitResult = {
  review_site_id: number;
  parent_site_id: number;
  status: string;
};

// Splits a saved survey row into the site / trails / restrooms parts of the
// website's POST /borp/v1/surveys body. Column names already match the
// website's field names, so values are copied as-is.
//
// Unanswered questions are left out: for a site the website already has,
// a missing field keeps the website's value. The trail and restroom are only
// sent if at least one of their questions was answered.
export function toWordPressAnswers(
  row: Record<string, unknown>,
): WordPressAnswers {
  const parts: Record<Target, Fields> = { site: {}, trail: {}, restroom: {} };
  for (const q of questionList) {
    const value = row[q.column];
    if (isEmpty(value)) continue;
    parts[q.target][q.column] = value as string | number | number[];
  }

  return {
    site: parts.site,
    trails: Object.keys(parts.trail).length > 0 ? [parts.trail] : [],
    restrooms: Object.keys(parts.restroom).length > 0 ? [parts.restroom] : [],
  };
}

export type PayloadInput = {
  survey: Tables<'surveys'>;
  site: Tables<'sites'>;
  surveyorName?: string | null;
  items: Pick<Tables<'survey_items'>, 'type' | 'notes'>[];
  trails: Pick<
    Tables<'trail_sessions'>,
    'total_distance_meters' | 'elevation_gain_m'
  >[];
  // Photo links the website can open (signed URLs), with a caption
  photos: { url: string; caption?: string }[];
  // The website's id for this site. Without it the website creates a new site.
  ancSiteId?: number | null;
};

const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

export function buildSurveyPayload({
  survey,
  site,
  surveyorName,
  items,
  trails,
  photos,
  ancSiteId,
}: PayloadInput): WordPressSurveyPayload {
  const answers = toWordPressAnswers(survey);

  // A new website site gets its name and location from the app's site.
  // For a site the website already has, these are left alone.
  if (!ancSiteId) {
    answers.site = {
      site_name: site.name.trim().slice(0, 254),
      loc_lat: site.lat,
      loc_long: site.lng,
      ...(site.city?.trim() ? { city: site.city.trim().slice(0, 254) } : {}),
      ...answers.site,
    };
  }

  const note = trails
    .map(
      trail =>
        `Trail recording: ${formatMiles(trail.total_distance_meters)}` +
        (trail.elevation_gain_m !== null
          ? `, ${Math.round(trail.elevation_gain_m)} m climb`
          : ''),
    )
    .join('\n');

  const payload: WordPressSurveyPayload = {
    survey_id: survey.id,
    ...answers,
    surveyed_at: dateLabel(survey.submitted_at ?? survey.created_at),
  };
  if (ancSiteId) payload.anc_site_id = ancSiteId;
  if (surveyorName?.trim()) payload.submitted_by = surveyorName.trim();
  if (note) payload.note = note;
  // Pin locations are placeholders until GPS is hooked up, so only the type
  // and notes are sent. Add lat/lng here once survey_items has real ones.
  if (items.length > 0)
    payload.pins = items.map(item => ({
      type: pinTypeLabel(item.type),
      ...(item.notes?.trim() ? { notes: item.notes.trim() } : {}),
    }));
  if (photos.length > 0) payload.photos = photos;
  return payload;
}

// Turns the website's error answer ({ message, data: { errors } }) into one
// readable message
export function wordPressErrorMessage(body: unknown): string {
  if (!body || typeof body !== 'object') return 'The website did not answer.';
  const { message, error, data } = body as {
    message?: unknown;
    error?: unknown;
    data?: { errors?: unknown };
  };
  const head =
    typeof message === 'string'
      ? message
      : typeof error === 'string'
        ? error
        : 'The website rejected the survey.';
  const errors = Array.isArray(data?.errors) ? data.errors.map(String) : [];
  return errors.length > 0 ? `${head}\n${errors.join('\n')}` : head;
}
