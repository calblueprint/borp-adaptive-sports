import type { SurveyItem } from '~/api/supabase/queries/surveys';
import { Text, View } from 'react-native';
import { pinTypeLabel } from '@/lib/survey';
import {
  formatDistanceIn,
  formatFeetInches,
  formatSlope,
} from '@/lib/trail/measure';
import styles from './styles';

type PinRowProps = {
  item: SurveyItem;
  number: number;
  photoCount?: number;
};

export default function PinRow({ item, number, photoCount }: PinRowProps) {
  const photos = photoCount
    ? ` · ${photoCount} ${photoCount === 1 ? 'photo' : 'photos'}`
    : '';

  // "0.09 mi in · 3.6% running, 1.2% cross · 3 ft 2 in wide"
  const measurements = [
    item.distance_m !== null ? formatDistanceIn(item.distance_m) : null,
    item.running_slope_percent !== null
      ? `${formatSlope(item.running_slope_percent)} running, ${formatSlope(item.cross_slope_percent ?? 0)} cross`
      : null,
    item.width_m !== null ? `${formatFeetInches(item.width_m)} wide` : null,
  ].filter(Boolean);

  return (
    <View style={styles.pinRow}>
      <View style={styles.pinBadge}>
        <Text style={styles.pinBadgeText}>{number}</Text>
      </View>
      <View style={styles.pinText}>
        <Text style={styles.pinTitle} numberOfLines={1}>
          {pinTypeLabel(item.type)}
          {photos !== '' && <Text style={styles.pinMeta}>{photos}</Text>}
        </Text>
        {measurements.length > 0 && (
          <Text style={styles.pinMeasurements}>{measurements.join(' · ')}</Text>
        )}
        <Text
          style={[styles.pinNotes, !item.notes && styles.pinNotesEmpty]}
          numberOfLines={2}
        >
          {item.notes || 'No notes'}
        </Text>
      </View>
    </View>
  );
}
