import type { MySurvey } from '~/api/supabase/queries/surveys';
import { Text, View } from 'react-native';
import { formatShortDate, statusLabel } from '@/lib/format';
import styles from './styles';

export default function SurveyRow({ survey }: { survey: MySurvey }) {
  const date = formatShortDate(survey.submitted_at ?? survey.created_at);
  return (
    <View style={styles.surveyRow}>
      <View style={styles.thumb} />
      <View style={styles.surveyText}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {survey.site?.name ?? 'Unknown trail'}
        </Text>
        <Text style={styles.meta}>
          {[statusLabel(survey.status), date].filter(Boolean).join(' · ')}
        </Text>
      </View>
    </View>
  );
}
