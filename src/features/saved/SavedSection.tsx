import type { Site } from '@/lib/sites';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import SiteSheet from '@/features/trails/SiteSheet';
import SavedTrailCard from './SavedTrailCard';
import styles from './styles';
import { useSavedSites } from './useSavedSites';
import { useSavedTrails } from './useSavedTrails';

export default function SavedSection() {
  const router = useRouter();
  const { sites } = useSavedSites();
  const { toggle } = useSavedTrails();
  const [selected, setSelected] = useState<Site | null>(null);

  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/saved')}
        style={styles.sectionHeader}
      >
        <Text style={styles.sectionTitle}>Saved</Text>
        <Text style={styles.chevron}>›</Text>
      </Pressable>
      {sites.length === 0 ? (
        <Text style={styles.empty}>No saved trails yet.</Text>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.rowContent}
        >
          {sites.map(site => (
            <SavedTrailCard
              key={site.id}
              site={site}
              style={styles.rowCard}
              onPress={() => setSelected(site)}
              onUnsave={() => void toggle(site.id)}
            />
          ))}
        </ScrollView>
      )}
      <SiteSheet
        site={selected}
        adding={false}
        onCreated={() => {}}
        onClose={() => setSelected(null)}
      />
    </View>
  );
}
