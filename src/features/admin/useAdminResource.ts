import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { NotFoundError } from '~/api/supabase/queries/admin';

type ResourceState<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
};

const LOAD_ERROR =
  'We couldn’t load this. Check your connection and try again.';

// Loads data each time the screen comes into focus. Data already on screen
// stays while it refreshes, so going back to a list doesn't flash a spinner
// or lose the scroll position.
export function useAdminResource<T>(load: () => Promise<T>) {
  const [state, setState] = useState<ResourceState<T>>({
    data: null,
    loading: true,
    error: null,
  });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion(value => value + 1), []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setState(prev => ({ ...prev, loading: true, error: null }));
      load().then(
        data => {
          if (active) setState({ data, loading: false, error: null });
        },
        (cause: unknown) => {
          const notFound = cause instanceof NotFoundError;
          if (!notFound) console.error('Admin dashboard failed to load', cause);
          if (active)
            setState(prev => ({
              ...prev,
              loading: false,
              error: notFound ? cause.message : LOAD_ERROR,
            }));
        },
      );
      return () => {
        active = false;
      };
    }, [load, version]),
  );

  return {
    data: state.data,
    // Only true for the first load; refreshes happen behind existing data
    loading: state.loading && state.data === null,
    error: state.error,
    reload,
  };
}
