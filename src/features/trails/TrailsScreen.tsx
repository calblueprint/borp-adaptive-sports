import type { Origin, Site, SortOrder, StatusFilter } from '@/lib/sites';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Header from '@/components/Header/Header';
import { useSavedTrails } from '@/features/saved/useSavedTrails';
import { filterSites } from '@/lib/sites';
import colors from '@/styles/colors';
import { fetchSites, fetchSurveyedSiteIds } from '~/api/supabase/queries/sites';
import FilterBar from './FilterBar';
import SiteCard from './SiteCard';
import SiteSheet from './SiteSheet';
import styles from './styles';

// TODO: replace with the user's real location once location is added
const DEFAULT_ORIGIN: Origin = { name: 'Default', lat: 0, lng: 0 };

export default function TrailsScreen() {
  const insets = useSafeAreaInsets();
  const { isSaved, toggle } = useSavedTrails();
  const [sites, setSites] = useState<Site[]>([]);
  const [surveyedIds, setSurveyedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<SortOrder>('nearest');
  const [selected, setSelected] = useState<Site | null>(null);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    // Skip state updates if the screen unmounts before the fetch resolves
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([fetchSites(), fetchSurveyedSiteIds()])
      .then(([data, surveyed]) => {
        if (!cancelled) {
          // A slow initial fetch must not overwrite a newly created trail.
          const fetchedIds = new Set(data.map(site => site.id));
          setSites(current => [
            ...current.filter(site => !fetchedIds.has(site.id)),
            ...data,
          ]);
          setSurveyedIds(surveyed);
        }
      })
      .catch(() => {
        if (!cancelled)
          setError(
            'Could not load trails. Check your connection and try again.',
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reload]);

  function created(site: Site) {
    setSites(current => [site, ...current.filter(item => item.id !== site.id)]);
    setQuery('');
    setAdding(false);
    setSelected(site);
  }

  function closeSheet() {
    setAdding(false);
    setSelected(null);
  }

  const results = filterSites(sites, {
    query,
    status,
    sort,
    origin: DEFAULT_ORIGIN,
    surveyedIds,
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <Header />
      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.searchHeading} accessibilityRole="header">
          Find a trail
        </Text>
        <TextInput
          accessibilityLabel="Search trails"
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Search trails"
          placeholderTextColor={colors.gray}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <FilterBar
          status={status}
          sort={sort}
          onStatusChange={setStatus}
          onSortChange={setSort}
        />
        {loading && (
          <ActivityIndicator
            accessibilityLabel="Loading trails"
            color={colors.black}
          />
        )}
        {error && (
          <View style={styles.loadError}>
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setReload(value => value + 1)}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        )}
        {!loading && !error && results.length === 0 && (
          <Text style={styles.meta}>
            {query.trim() || status !== 'all'
              ? 'No trails match. Try another search or filter.'
              : 'No trails yet. Add the first trail using the + button.'}
          </Text>
        )}
        {results.map(site => (
          <SiteCard
            key={site.id}
            site={site}
            saved={isSaved(site.id)}
            onPress={() => setSelected(site)}
            onToggleSave={() => void toggle(site.id)}
          />
        ))}
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add a trail"
        onPress={() => {
          Keyboard.dismiss();
          setAdding(true);
        }}
        style={({ pressed }) => [
          styles.addButton,
          { bottom: insets.bottom + 20 },
          pressed && styles.addButtonPressed,
        ]}
      >
        <Text style={styles.addIcon}>+</Text>
      </Pressable>

      <SiteSheet
        site={selected}
        adding={adding}
        onCreated={created}
        onClose={closeSheet}
      />
    </SafeAreaView>
  );
}
