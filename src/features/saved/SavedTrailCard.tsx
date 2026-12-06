import type { Site } from '@/lib/sites';
import type { StyleProp, ViewStyle } from 'react-native';
import { Image, Pressable, Text, View } from 'react-native';
import HeartFilled from '@/icons/heart-filled.svg';
import fillerImage from '~/assets/bp-icon.png';
import styles from './styles';

type SavedTrailCardProps = {
  site: Site;
  onPress: () => void;
  onUnsave: () => void;
  style?: StyleProp<ViewStyle>;
};

export default function SavedTrailCard({
  site,
  onPress,
  onUnsave,
  style,
}: SavedTrailCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.card, style]}
    >
      <View>
        <Image source={fillerImage} style={styles.cardImage} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Remove from saved trails"
          hitSlop={8}
          onPress={onUnsave}
          style={styles.heartButton}
        >
          <HeartFilled width={20} height={20} />
        </Pressable>
      </View>
      <Text style={styles.cardName} numberOfLines={1}>
        {site.name}
      </Text>
      <Text style={styles.cardMeta} numberOfLines={1}>
        lat: {site.lat} · lng: {site.lng}
      </Text>
    </Pressable>
  );
}
