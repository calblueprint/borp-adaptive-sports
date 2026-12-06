import type { Profile } from '@/lib/profiles';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { fetchProfile } from '~/api/supabase/queries/profiles';
import { cacheProfile, readCachedProfile } from './profileCache';

type ProfileState = {
  userId: string;
  profile: Profile | null;
  error: string | null;
};

const ProfileContext = createContext<{
  profile: Profile | null;
  isLoading: boolean;
  error: string | null;
  reload: () => void;
  patchProfile: (changes: Partial<Profile>) => void;
} | null>(null);

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.email_confirmed_at ? session.user.id : undefined;
  const [state, setState] = useState<ProfileState | null>(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => {
    setState(current => (current?.error ? null : current));
    setVersion(value => value + 1);
  }, []);

  // changes the profile in memory so the screen updates instantly
  const patchProfile = useCallback((changes: Partial<Profile>) => {
    setState(current =>
      current?.profile
        ? { ...current, profile: { ...current.profile, ...changes } }
        : current,
    );
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProfile(id: string) {
      const cached = version === 0 ? await readCachedProfile(id) : null;
      if (!active) return;
      if (cached) setState({ userId: id, profile: cached, error: null });
      try {
        const profile = await fetchProfile(id);
        if (!active) return;
        setState({ userId: id, profile, error: null });
        await cacheProfile(id, profile);
      } catch (cause) {
        console.error('Failed to load profile', cause);
        if (active && !cached)
          setState({
            userId: id,
            profile: null,
            error:
              'Unable to load your profile. Check your connection and try again.',
          });
      }
    }
    if (userId) void loadProfile(userId);
    return () => {
      active = false;
    };
  }, [userId, version]);

  const current = state?.userId === userId ? state : null;
  return (
    <ProfileContext.Provider
      value={{
        profile: current?.profile ?? null,
        isLoading: !!userId && !current,
        error: current?.error ?? null,
        reload,
        patchProfile,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context)
    throw new Error('useProfile must be used inside ProfileProvider.');
  return context;
}
