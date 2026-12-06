import { useProfile } from '@/features/profile/ProfileProvider';
import { updateProfile } from '~/api/supabase/queries/profiles';

export function useSavedTrails() {
  const { profile, patchProfile } = useProfile();
  const savedIds = profile?.saved_trails ?? [];

  function isSaved(siteId: string) {
    return savedIds.includes(siteId);
  }

  async function toggle(siteId: string) {
    if (!profile) return;
    const previous = profile.saved_trails;
    const next = previous.includes(siteId)
      ? previous.filter(id => id !== siteId)
      : [...previous, siteId];
    patchProfile({ saved_trails: next });
    try {
      await updateProfile(profile.id, { saved_trails: next });
    } catch (e) {
      console.warn('Could not update saved trails', e);
      patchProfile({ saved_trails: previous });
    }
  }

  return { savedIds, isSaved, toggle };
}
