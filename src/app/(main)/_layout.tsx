import { Stack } from 'expo-router';
import { useProfile } from '@/features/profile/ProfileProvider';

export default function AppLayout() {
  const { profile } = useProfile();
  // This group only mounts once the profile has loaded (see useScreenGroup),
  // and unmounts while it reloads, so `profile` is never missing here.
  // Hiding the screens is only for the UI: RLS (private.is_admin()) is what
  // actually keeps admin data from other users.
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={profile?.role === 'admin'}>
        <Stack.Screen name="admin" />
      </Stack.Protected>
    </Stack>
  );
}
