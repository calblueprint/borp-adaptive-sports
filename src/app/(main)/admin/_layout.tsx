import { Stack } from 'expo-router';

// Admin screens draw their own back button and title, like the rest of the app
export default function AdminLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
