import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import TextField from '@/components/TextField/TextField';
import {
  formatCoordinates,
  formatMiles,
  formatShortDate,
  statusLabel,
} from '@/lib/format';
import { fetchSiteSurveys } from '~/api/supabase/queries/admin';
import {
  ListRow,
  LoadState,
  ScreenTop,
  Section,
  SegmentedControl,
} from './components';
import styles from './styles';
import { useAdminResource } from './useAdminResource';

type Filter = 'all' | 'submitted' | 'draft';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'draft', label: 'Drafts' },
];

export default function AdminSiteScreen() {
  const router = useRouter();
  const { siteId } = useLocalSearchParams<{ siteId: string }>();
  const load = useCallback(() => fetchSiteSurveys(siteId), [siteId]);
  const { data, loading, error, reload } = useAdminResource(load);
  const [filter, setFilter] = useState<Filter>('all');

  const site = data?.site;
  const surveys = (data?.surveys ?? []).filter(
    survey => filter === 'all' || survey.status === filter,
  );
  const place = [site?.park, site?.city].filter(Boolean).join(' · ');

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.sections}>
          <ScreenTop
            title={site?.name ?? 'Trail'}
            subtitle={
              site ? place || formatCoordinates(site.lat, site.lng) : undefined
            }
          />
          <LoadState loading={loading} error={error} reload={reload} />

          {site && (
            <View style={styles.fields}>
              <TextField label="Name" value={site.name} readOnly />
              <TextField
                label="Park"
                value={site.park ?? ''}
                placeholder="Not provided"
                readOnly
              />
              <View style={styles.fieldRow}>
                <View style={styles.fieldHalf}>
                  <TextField
                    label="City"
                    value={site.city ?? ''}
                    placeholder="Not provided"
                    readOnly
                  />
                </View>
                <View style={styles.fieldHalf}>
                  <TextField
                    label="County"
                    value={site.county ?? ''}
                    placeholder="Not provided"
                    readOnly
                  />
                </View>
              </View>
              <View style={styles.fieldRow}>
                <View style={styles.fieldHalf}>
                  <TextField
                    label="Surface"
                    value={site.surface_type ?? ''}
                    placeholder="Not provided"
                    readOnly
                  />
                </View>
                <View style={styles.fieldHalf}>
                  <TextField
                    label="Length"
                    value={
                      site.trail_length_m === null
                        ? ''
                        : formatMiles(site.trail_length_m)
                    }
                    placeholder="Not provided"
                    readOnly
                  />
                </View>
              </View>
              <TextField
                label="Location"
                value={formatCoordinates(site.lat, site.lng)}
                readOnly
              />
              {!!site.notes && (
                <TextField
                  label="Notes"
                  value={site.notes}
                  multiline
                  readOnly
                />
              )}
            </View>
          )}

          {data && (
            <Section label={`Surveys (${data.surveys.length})`}>
              <SegmentedControl
                options={FILTERS}
                value={filter}
                onChange={setFilter}
              />
              <View>
                {surveys.length === 0 && (
                  <Text style={styles.empty}>
                    {data.surveys.length === 0
                      ? 'No surveys for this trail yet.'
                      : 'No surveys with this status.'}
                  </Text>
                )}
                {surveys.map((survey, index) => (
                  <ListRow
                    key={survey.id}
                    title={survey.surveyor?.name ?? 'Unknown volunteer'}
                    lead={
                      survey.status === 'submitted'
                        ? statusLabel(survey.status)
                        : undefined
                    }
                    meta={[
                      survey.status === 'submitted'
                        ? null
                        : statusLabel(survey.status),
                      formatShortDate(survey.submitted_at ?? survey.created_at),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    divider={index > 0}
                    onPress={() =>
                      router.push({
                        pathname: '/admin/surveys/[surveyId]',
                        params: { surveyId: survey.id },
                      })
                    }
                  />
                ))}
              </View>
            </Section>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
