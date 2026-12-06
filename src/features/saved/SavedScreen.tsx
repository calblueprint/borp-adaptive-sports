import type { Site } from '@/lib/sites';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackButton from '@/components/BackButton/BackButton';
import SiteSheet from '@/features/trails/SiteSheet';
import colors from '@/styles/colors';
import SavedTrailCard from './SavedTrailCard';
import styles from './styles';
import { useSavedSites } from './useSavedSites';
import { useSavedTrails } from './useSavedTrails';

export default function SavedScreen() {
  const { sites, loading, error } = useSavedSites();
  const { toggle } = useSavedTrails();
  const [selected, setSelected] = useState<Site | null>(null);

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={sites}
        keyExtractor={site => site.id}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.grid}
        ListHeaderComponent={
          <>
            <BackButton style={styles.backButton} />
            <Text style={styles.title}>Saved</Text>
          </>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.black} />
          ) : error ? (
            <Text style={styles.error}>{error}</Text>
          ) : (
            <Text style={styles.empty}>
              No saved trails yet. Tap the heart on a trail to save it.
            </Text>
          )
        }
        renderItem={({ item }) => (
          <SavedTrailCard
            site={item}
            style={styles.gridCard}
            onPress={() => setSelected(item)}
            onUnsave={() => void toggle(item.id)}
          />
        )}
      />
      <SiteSheet
        site={selected}
        adding={false}
        onCreated={() => {}}
        onClose={() => setSelected(null)}
      />
    </SafeAreaView>
  );
}
