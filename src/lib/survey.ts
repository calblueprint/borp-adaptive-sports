import type { TablesInsert } from '~/api/supabase/database.types';
import {
  ACTIVITIES,
  DOG_POLICIES,
  FACILITIES,
  Option,
  PARKING_ACCESS,
  PARKING_SURFACES,
  PICNIC_ACCESS,
  REGIONS,
  RESTROOM_ACCESS,
  RESTROOM_FEATURES,
  RESTROOM_TYPES,
  SITE_TYPES,
  TRAIL_GRADES,
  TRAIL_LENGTHS,
  TRAIL_TERRAINS,
  TRAIL_WIDTHS,
  YES_NO,
} from './surveyOptions';

// The survey columns the user fills in. Everything else on the row
// (ids, status, timestamps, review and website fields) is set by the app
// or BORP.
export type SurveyAnswersRow = Omit<
  TablesInsert<'surveys'>,
  | 'id'
  | 'site_id'
  | 'surveyor_id'
  | 'status'
  | 'version'
  | 'created_at'
  | 'updated_at'
  | 'submitted_at'
  | 'reviewer_id'
  | 'review_notes'
  | 'wp_review_site_id'
  | 'wp_status'
  | 'wp_sent_at'
  | 'wp_error'
  // Measured during the trail session, not part of the pre-survey form
  | 'trailhead_width_m'
  | 'trailhead_width_method'
>;

// Which part of the website's POST /surveys body an answer goes in.
// Each column is named exactly like the website's field, so
// the column name is also the key that's sent.
export type Target = 'site' | 'trail' | 'restroom';

// text: free text. single: one option id. multi: a list of option ids.
export type QuestionType = 'text' | 'single' | 'multi';

export type Question = {
  section: string;
  column: keyof SurveyAnswersRow;
  target: Target;
  label: string;
  type: QuestionType;
  options?: readonly Option[];
  maxLength?: number;
  multiline?: boolean;
  // Needed when any other question with the same target is answered
  // (the website requires a name for a new trail)
  requiredWithTarget?: boolean;
};

export type AnswerValue = string | number | number[] | undefined;
export type Answers = Record<string, AnswerValue>;

// Free-text limits. The website has no limit on its long text fields; 1000
// keeps answers readable.
const NOTES = { type: 'text', multiline: true, maxLength: 1000 } as const;

export const questionList: Question[] = [
  // ---- Site ----
  {
    section: 'Site Information',
    column: 'site_type_ids',
    target: 'site',
    label: 'What type of site is this?',
    type: 'multi',
    options: SITE_TYPES,
  },
  {
    section: 'Site Information',
    column: 'region_ids',
    target: 'site',
    label: 'Which region is this site in?',
    type: 'multi',
    options: REGIONS,
  },
  {
    section: 'Site Information',
    column: 'street',
    target: 'site',
    label: 'Street address',
    type: 'text',
    maxLength: 128,
  },
  {
    section: 'Site Information',
    column: 'zip',
    target: 'site',
    label: 'ZIP code',
    type: 'text',
    maxLength: 15,
  },

  {
    section: 'Parking',
    column: 'access_parking',
    target: 'site',
    label: 'Are there designated accessible parking spaces?',
    type: 'single',
    options: PARKING_ACCESS,
  },
  {
    section: 'Parking',
    column: 'van_park',
    target: 'site',
    label: 'Is there van-accessible parking?',
    type: 'single',
    options: YES_NO,
  },
  {
    section: 'Parking',
    column: 'level_park',
    target: 'site',
    label: 'Is the accessible parking level (sloped no more than 2%)?',
    type: 'single',
    options: YES_NO,
  },
  {
    section: 'Parking',
    column: 'park_surface_ids',
    target: 'site',
    label: 'What is the parking surface like?',
    type: 'multi',
    options: PARKING_SURFACES,
  },
  {
    section: 'Parking',
    column: 'parking_notes',
    target: 'site',
    label: 'Parking notes',
    ...NOTES,
  },

  {
    section: 'Activities',
    column: 'activity_ids',
    target: 'site',
    label: 'Which activities are available?',
    type: 'multi',
    options: ACTIVITIES,
  },
  {
    section: 'Activities',
    column: 'dog_id',
    target: 'site',
    label: 'What is the dog policy?',
    type: 'single',
    options: DOG_POLICIES,
  },
  {
    section: 'Activities',
    column: 'dog_notes',
    target: 'site',
    label: 'Dog policy notes',
    ...NOTES,
  },

  {
    section: 'Facilities',
    column: 'facility_ids',
    target: 'site',
    label: 'Which accessible facilities are available?',
    type: 'multi',
    options: FACILITIES,
  },
  {
    section: 'Facilities',
    column: 'access_vis_center',
    target: 'site',
    label: 'Is there an accessible visitor center?',
    type: 'single',
    options: YES_NO,
  },
  {
    section: 'Facilities',
    column: 'center_notes',
    target: 'site',
    label: 'Visitor center notes (location, what is accessible)',
    ...NOTES,
  },

  {
    section: 'Picnic Area',
    column: 'access_picnic',
    target: 'site',
    label: 'Is there an accessible picnic area?',
    type: 'single',
    options: PICNIC_ACCESS,
  },
  {
    section: 'Picnic Area',
    column: 'pic_firm_travel',
    target: 'site',
    label: 'Is the route to the picnic area firm?',
    type: 'single',
    options: YES_NO,
  },
  {
    section: 'Picnic Area',
    column: 'pic_firm_surface',
    target: 'site',
    label: 'Is the ground around the tables firm?',
    type: 'single',
    options: YES_NO,
  },
  {
    section: 'Picnic Area',
    column: 'pic_knee_clearance',
    target: 'site',
    label: 'Do the tables have knee clearance for a wheelchair?',
    type: 'single',
    options: YES_NO,
  },
  {
    section: 'Picnic Area',
    column: 'pic_notes',
    target: 'site',
    label: 'Picnic area notes',
    ...NOTES,
  },

  {
    section: 'Beach and Camping',
    column: 'beach_wheelchair',
    target: 'site',
    label: 'Are beach wheelchairs available?',
    type: 'single',
    options: YES_NO,
  },
  {
    section: 'Beach and Camping',
    column: 'beach_chair_notes',
    target: 'site',
    label: 'Beach wheelchair notes',
    ...NOTES,
  },
  {
    section: 'Beach and Camping',
    column: 'access_campsites',
    target: 'site',
    label: 'Are there accessible campsites?',
    type: 'single',
    options: YES_NO,
  },

  // ---- Restroom (one per survey) ----
  {
    section: 'Restroom',
    column: 'accessible',
    target: 'restroom',
    label: 'Is there an accessible restroom?',
    type: 'single',
    options: RESTROOM_ACCESS,
  },
  {
    section: 'Restroom',
    column: 'rest_location',
    target: 'restroom',
    label: 'Where is the restroom?',
    type: 'text',
    maxLength: 1000,
  },
  {
    section: 'Restroom',
    column: 'type_ids',
    target: 'restroom',
    label: 'What type of restroom is it?',
    type: 'multi',
    options: RESTROOM_TYPES,
  },
  {
    section: 'Restroom',
    column: 'feature_ids',
    target: 'restroom',
    label: 'Which accessibility features does it have?',
    type: 'multi',
    options: RESTROOM_FEATURES,
  },
  {
    section: 'Restroom',
    column: 'rest_notes',
    target: 'restroom',
    label: 'Restroom notes',
    ...NOTES,
  },

  // ---- Trail (one per survey) ----
  {
    section: 'Trail',
    column: 'trail_name',
    target: 'trail',
    label: 'Trail name',
    type: 'text',
    maxLength: 254,
    requiredWithTarget: true,
  },
  {
    section: 'Trail',
    column: 'access_point',
    target: 'trail',
    label: 'Where does the trail start? (access point)',
    ...NOTES,
  },
  {
    section: 'Trail',
    column: 'trail_desc',
    target: 'trail',
    label: 'Trail description',
    ...NOTES,
  },
  {
    section: 'Trail',
    column: 'trail_length_id',
    target: 'trail',
    label: 'How long is the trail?',
    type: 'single',
    options: TRAIL_LENGTHS,
  },
  {
    section: 'Trail',
    column: 'trail_length',
    target: 'trail',
    label: 'Exact length, if known (for example "1.3 mile loop")',
    type: 'text',
    maxLength: 254,
  },
  {
    section: 'Trail',
    column: 'avg_width',
    target: 'trail',
    label: 'How wide is the trail usually?',
    type: 'single',
    options: TRAIL_WIDTHS,
  },
  {
    section: 'Trail',
    column: 'width_notes',
    target: 'trail',
    label: 'Width notes (narrow spots)',
    ...NOTES,
  },
  {
    section: 'Trail',
    column: 'elev_change',
    target: 'trail',
    label: 'Elevation change',
    type: 'text',
    maxLength: 1000,
  },
  {
    section: 'Trail',
    column: 'avg_grade',
    target: 'trail',
    label: 'How steep is the trail usually?',
    type: 'single',
    options: TRAIL_GRADES,
  },
  {
    section: 'Trail',
    column: 'grade_notes',
    target: 'trail',
    label: 'Grade notes (steep stretches)',
    ...NOTES,
  },
  {
    section: 'Trail',
    column: 'avg_terrain',
    target: 'trail',
    label: 'What is the trail surface like?',
    type: 'single',
    options: TRAIL_TERRAINS,
  },
  {
    section: 'Trail',
    column: 'terrain_notes',
    target: 'trail',
    label: 'Surface notes',
    ...NOTES,
  },
  {
    section: 'Trail',
    column: 'obstacles',
    target: 'trail',
    label: 'Obstacles (roots, steps, gates, and so on)',
    ...NOTES,
  },
];

export function isEmpty(value: unknown) {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '') ||
    (Array.isArray(value) && value.length === 0)
  );
}

const hasOption = (q: Question, id: unknown) =>
  typeof id === 'number' && !!q.options?.some(o => o.id === id);

export function validateAnswer(q: Question, value: AnswerValue): string | null {
  if (isEmpty(value)) return null;

  switch (q.type) {
    case 'text': {
      if (typeof value !== 'string') return 'Enter text';
      const limit = q.maxLength ?? 500;
      if (value.trim().length > limit) {
        return `Keep it under ${limit} characters`;
      }
      return null;
    }
    case 'single':
      return hasOption(q, value) ? null : 'Choose one of the options';
    case 'multi':
      return Array.isArray(value) &&
        value.every(id => hasOption(q, id)) &&
        new Set(value).size === value.length
        ? null
        : 'Choose from the listed options';
  }
}

export function validateAll(answers: Answers) {
  const errors: Record<string, string> = {};
  for (const q of questionList) {
    const error = validateAnswer(q, answers[q.column]);
    if (error) errors[q.column] = error;
  }

  // A trail needs a name once any trail question is answered
  for (const q of questionList) {
    if (!q.requiredWithTarget || !isEmpty(answers[q.column])) continue;
    const othersAnswered = questionList.some(
      other =>
        other.target === q.target &&
        other.column !== q.column &&
        !isEmpty(answers[other.column]),
    );
    if (othersAnswered)
      errors[q.column] ??= `Enter the ${q.label.toLowerCase()}`;
  }
  return errors;
}

export function toRow(answers: Answers): SurveyAnswersRow {
  // Built by column name in a loop, so TypeScript can't match each value to
  // its column here. Column names are still checked via Question['column'].
  const row: Record<string, string | number | number[] | null> = {};

  for (const q of questionList) {
    const value = answers[q.column];
    if (isEmpty(value)) row[q.column] = null;
    else if (typeof value === 'string') row[q.column] = value.trim();
    else row[q.column] = value as number | number[];
  }
  return row as SurveyAnswersRow;
}

// A saved answer as text, using the option labels: "Yes", "Hiking, Picnic"
export function answerLabel(q: Question, value: unknown): string {
  if (isEmpty(value)) return 'Not answered';
  const label = (id: unknown) =>
    q.options?.find(o => o.id === id)?.label ??
    `Unknown option (${String(id)})`;
  if (q.type === 'single') return label(value);
  if (q.type === 'multi' && Array.isArray(value))
    return value.map(label).join(', ');
  return String(value);
}

// What a surveyor can pin during a trail session (survey_items.type)
export const PIN_TYPES = [
  { value: 'narrow_spot', label: 'Narrow spot' },
  { value: 'steep_stretch', label: 'Steep stretch' },
  { value: 'tilted_path', label: 'Tilted path' },
  { value: 'surface', label: 'Surface' },
  { value: 'obstacle', label: 'Obstacle' },
  { value: 'something_else', label: 'Something else' },
];

export const pinTypeLabel = (type: string) =>
  PIN_TYPES.find(t => t.value === type)?.label ?? type;
