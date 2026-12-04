import type { AdminSite } from '~/api/supabase/queries/admin';
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { matchesSearch, plural } from '@/lib/format';
import { fetchAdminSites } from '~/api/supabase/queries/admin';
import {
  ListRow,
  LoadState,
  ScreenTop,
  SearchBar,
  SegmentedControl,
} from './components';
import styles from './styles';
import { useAdminResource } from './useAdminResource';

type Filter = 'all' | 'needs' | 'surveyed';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'needs', label: 'Needs survey' },
  { value: 'surveyed', label: 'Surveyed' },
];

const surveyCount = (site: AdminSite) => site.surveys[0]?.count ?? 0;

export default function AdminSitesScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const { data, loading, error, reload } = useAdminResource(fetchAdminSites);

  const sites = (data ?? []).filter(
    site =>
      matchesSearch(site.name, query) &&
      (filter === 'all' ||
        (filter === 'needs' ? surveyCount(site) === 0 : surveyCount(site) > 0)),
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <FlatList
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        data={sites}
        keyExtractor={site => site.id}
        ListHeaderComponent={
          <View style={styles.sections}>
            <ScreenTop title="Trails" />
            <View style={styles.filters}>
              <SearchBar
                value={query}
                onChange={setQuery}
                placeholder="Search trails"
              />
              <SegmentedControl
                options={FILTERS}
                value={filter}
                onChange={setFilter}
              />
            </View>
            <LoadState loading={loading} error={error} reload={reload} />
          </View>
        }
        ListEmptyComponent={
          data ? (
            <Text style={styles.empty}>
              {data.length === 0
                ? 'No trails yet.'
                : 'No trails match. Try another name or filter.'}
            </Text>
          ) : undefined
        }
        renderItem={({ item: site, index }) => {
          const count = surveyCount(site);
          return (
            <ListRow
              title={site.name}
              lead={count === 0 ? 'Not surveyed' : undefined}
              meta={
                [count > 0 && plural(count, 'survey'), site.park]
                  .filter(Boolean)
                  .join(' · ') || undefined
              }
              divider={index > 0}
              onPress={() =>
                router.push({
                  pathname: '/admin/sites/[siteId]',
                  params: { siteId: site.id },
                })
              }
            />
          );
        }}
      />
    </SafeAreaView>
  );
}
