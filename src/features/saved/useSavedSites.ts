import type { Site } from '@/lib/sites';
import { useEffect, useState } from 'react';
import { fetchSites } from '~/api/supabase/queries/sites';
import { useSavedTrails } from './useSavedTrails';

export function useSavedSites() {
  const { savedIds } = useSavedTrails();
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchSites()
      .then(data => {
        if (!cancelled) setSites(data);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load saved trails.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    sites: sites.filter(site => savedIds.includes(site.id)),
    loading,
    error,
  };
}
