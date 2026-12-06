import type { SurveyPerson } from '~/api/supabase/queries/admin';
import { useCallback } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import PinRow from '@/features/survey/PinRow/PinRow';
import {
  formatMiles,
  formatShortDate,
  plural,
  shortName,
  statusLabel,
} from '@/lib/format';
import { answerLabel, pinTypeLabel, questionList } from '@/lib/survey';
import { formatWidth } from '@/lib/trail/measure';
import { fetchSurveyDetails } from '~/api/supabase/queries/admin';
import {
  InfoRow,
  LoadState,
  PhotoTile,
  ScreenTop,
  Section,
  TrackRow,
} from './components';
import styles from './styles';
import { useAdminResource } from './useAdminResource';
import { WebsiteSection } from './WebsiteSection';

const person = (who: SurveyPerson | null) =>
  who ? `${who.name} (${who.email})` : 'Nobody yet';

export default function AdminSurveyScreen() {
  const { surveyId } = useLocalSearchParams<{ surveyId: string }>();
  const load = useCallback(() => fetchSurveyDetails(surveyId), [surveyId]);
  const { data, loading, error, reload } = useAdminResource(load);

  if (!data)
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={[styles.content, styles.sections]}>
          <ScreenTop title="Survey" />
          <LoadState loading={loading} error={error} reload={reload} />
        </View>
      </SafeAreaView>
    );

  const { survey, site, items, photos, trails } = data;
  const distance = trails.reduce((sum, t) => sum + t.total_distance_meters, 0);
  const subtitle = [
    shortName(survey.surveyor?.name),
    formatShortDate(survey.submitted_at ?? survey.created_at),
    trails.length > 0 && formatMiles(distance),
    plural(items.length, 'pin'),
  ]
    .filter(Boolean)
    .join(' · ');

  const itemLabel = new Map(
    items.map(item => [item.id, pinTypeLabel(item.type)]),
  );
  const photoCount = (itemId: string) =>
    photos.filter(photo => photo.survey_item_id === itemId).length;

  const info = [
    { label: 'Status', value: statusLabel(survey.status) },
    { label: 'Surveyor', value: person(survey.surveyor) },
    { label: 'Reviewer', value: person(survey.reviewer) },
    { label: 'Started', value: formatShortDate(survey.created_at) },
    {
      label: 'Submitted',
      value: formatShortDate(survey.submitted_at) || 'Not yet',
    },
    { label: 'Version', value: String(survey.version) },
    {
      label: 'Trailhead width',
      value:
        survey.trailhead_width_m === null
          ? 'Not measured'
          : formatWidth(survey.trailhead_width_m),
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.sections}>
          <ScreenTop title={site.name} subtitle={subtitle} />
          {error && <LoadState loading={false} error={error} reload={reload} />}

          <Section label="Survey">
            <View>
              {info.map((row, index) => (
                <InfoRow
                  key={row.label}
                  label={row.label}
                  value={row.value}
                  divider={index > 0}
                />
              ))}
            </View>
          </Section>

          <WebsiteSection details={data} onSent={reload} />

          {!!survey.review_notes && (
            <Section label="Review notes">
              <View style={styles.note}>
                <Text selectable style={styles.noteText}>
                  {survey.review_notes}
                </Text>
              </View>
            </Section>
          )}

          <Section label="Pins">
            {items.length === 0 ? (
              <Text style={styles.empty}>No pins from this survey.</Text>
            ) : (
              <View>
                {items.map((item, index) => (
                  <View key={item.id} style={index > 0 && styles.pinDivider}>
                    <PinRow
                      item={item}
                      number={index + 1}
                      photoCount={photoCount(item.id)}
                    />
                  </View>
                ))}
              </View>
            )}
          </Section>

          <Section label="Answers">
            <View>
              {questionList.map((question, index) => (
                <InfoRow
                  key={question.column}
                  label={question.label}
                  value={answerLabel(question, survey[question.column])}
                  divider={index > 0}
                  stacked
                />
              ))}
            </View>
          </Section>

          <Section label={`Photos (${photos.length})`}>
            {photos.length === 0 ? (
              <Text style={styles.empty}>No photos from this survey.</Text>
            ) : (
              <View style={styles.photoGrid}>
                {photos.map(photo => (
                  <PhotoTile
                    key={photo.id}
                    path={photo.storage_path}
                    uploaded={photo.uploaded}
                    caption={
                      photo.survey_item_id
                        ? itemLabel.get(photo.survey_item_id)
                        : undefined
                    }
                  />
                ))}
              </View>
            )}
          </Section>

          <Section label={`Trail recordings (${trails.length})`}>
            {trails.length === 0 ? (
              <Text style={styles.empty}>No trail recordings linked.</Text>
            ) : (
              <View>
                {trails.map((trail, index) => (
                  <TrackRow
                    key={trail.id}
                    title={`${formatMiles(trail.total_distance_meters)} recorded`}
                    meta={[
                      formatShortDate(trail.recorded_at),
                      trail.elevation_gain_m !== null &&
                        `${Math.round(trail.elevation_gain_m)} m climb`,
                      plural(trail.point_count, 'point'),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    path={trail.storage_path}
                    divider={index > 0}
                  />
                ))}
              </View>
            )}
          </Section>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
