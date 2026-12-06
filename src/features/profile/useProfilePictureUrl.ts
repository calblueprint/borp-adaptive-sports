import { useEffect, useState } from 'react';
import { getProfilePictureUrl } from '~/api/supabase/queries/profilePictures';

export function useProfilePictureUrl(
  path: string | null | undefined,
): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!path) {
      setUrl(null);
      return;
    }
    let cancelled = false;
    getProfilePictureUrl(path)
      .then(signed => {
        if (!cancelled) setUrl(signed);
      })
      .catch(e => {
        console.warn('Could not load profile picture link', e);
        if (!cancelled) setUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  return url;
}
