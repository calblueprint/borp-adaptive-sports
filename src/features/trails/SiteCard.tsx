import type { Site } from '@/lib/sites';
import { Image, Pressable, Text, View } from 'react-native';
import HeartFilled from '@/icons/heart-filled.svg';
import Heart from '@/icons/heart.svg';
import fillerImage from '~/assets/bp-icon.png';
import styles from './styles';

type SiteCardProps = {
  site: Site;
  saved: boolean;
  onPress: () => void;
  onToggleSave: () => void;
};

export default function SiteCard({
  site,
  saved,
  onPress,
  onToggleSave,
}: SiteCardProps) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.card}>
      <View>
        <Image source={fillerImage} style={styles.image} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove from saved trails' : 'Save trail'}
          hitSlop={8}
          onPress={onToggleSave}
          style={styles.heartButton}
        >
          {saved ? (
            <HeartFilled width={24} height={24} />
          ) : (
            <Heart width={24} height={24} />
          )}
        </Pressable>
      </View>
      <Text style={styles.name}>{site.name}</Text>
      <Text style={styles.meta}>
        lat: {site.lat} · lng: {site.lng}
      </Text>
    </Pressable>
  );
}
