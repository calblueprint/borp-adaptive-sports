import type { SurveyDetails } from './admin';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { pinTypeLabel } from '@/lib/survey';
import {
  buildSurveyPayload,
  wordPressErrorMessage,
  WordPressSubmitResult,
} from '@/lib/wordpressSurvey';
import supabase from '../client';

// Photo links sent to the website. They're only links (the website doesn't
// copy the files), so they have to stay valid while BORP reviews the survey.
const PHOTO_LINK_SECONDS = 90 * 24 * 60 * 60;

async function signPhotos(details: SurveyDetails) {
  const uploaded = details.photos.filter(photo => photo.uploaded);
  if (uploaded.length === 0) return [];

  const { data, error } = await supabase.storage
    .from('photos')
    .createSignedUrls(
      uploaded.map(photo => photo.storage_path),
      PHOTO_LINK_SECONDS,
    );
  if (error) throw new Error(`Could not link photos: ${error.message}`);

  const pinNumber = new Map(details.items.map((item, i) => [item.id, i + 1]));
  return uploaded.flatMap((photo, i) => {
    const url = data[i]?.signedUrl;
    if (!url) return [];
    const item = details.items.find(it => it.id === photo.survey_item_id);
    return [
      {
        url,
        ...(item
          ? {
              caption: `Pin ${pinNumber.get(item.id)}: ${pinTypeLabel(item.type)}`,
            }
          : {}),
      },
    ];
  });
}

// Sends a submitted survey to accessca.org's review queue through the
// `wordpress` Edge Function (admins only). Sending the same survey again
// updates the same review copy until BORP accepts or rejects it.
// The function also saves the result on the survey (wp_* columns).
export async function sendSurveyToWordPress(
  details: SurveyDetails,
): Promise<WordPressSubmitResult> {
  const payload = buildSurveyPayload({
    survey: details.survey,
    site: details.site,
    surveyorName: details.survey.surveyor?.name,
    items: details.items,
    trails: details.trails,
    photos: await signPhotos(details),
  });

  const { data, error } =
    await supabase.functions.invoke<WordPressSubmitResult>('wordpress', {
      body: { action: 'submit', payload },
    });
  if (error instanceof FunctionsHttpError) {
    const body: unknown = await error.context.json().catch(() => null);
    throw new Error(wordPressErrorMessage(body));
  }
  if (error || !data) {
    throw new Error(error?.message ?? 'The website did not answer.');
  }
  return data;
}
