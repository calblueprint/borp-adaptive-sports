import type { MySurvey } from '~/api/supabase/queries/surveys';
import { Pressable, Text, View } from 'react-native';
import Microphone from '@/icons/microphone.svg';
import { formatShortDate, statusLabel } from '@/lib/format';
import SavedRecordings from './SavedRecordings';
import styles from './styles';

export default function SurveyRow({
  survey,
  expanded,
  onToggle,
}: {
  survey: MySurvey;
  expanded: boolean;
  onToggle: () => void;
}) {
  const date = formatShortDate(survey.submitted_at ?? survey.created_at);
  const name = survey.site?.name ?? 'Unknown trail';
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${statusLabel(survey.status)}, ${date}. Voice notes`}
        accessibilityState={{ expanded }}
        onPress={onToggle}
        style={styles.surveyRow}
      >
        <View style={styles.thumb} />
        <View style={styles.surveyText}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.meta}>
            {[statusLabel(survey.status), date].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <Microphone width={18} height={18} />
      </Pressable>
      {expanded && (
        <View style={styles.voiceNotes}>
          <SavedRecordings surveyId={survey.id} />
        </View>
      )}
    </View>
  );
}
