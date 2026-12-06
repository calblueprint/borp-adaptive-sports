import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import BackButton from '@/components/BackButton/BackButton';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProfile } from '@/features/profile/ProfileProvider';
import styles from './styles';

export default function SettingsScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { profile } = useProfile();
  const email = session?.user.email ?? profile?.email ?? '';

  return (
    <SafeAreaView style={styles.safe}>
      <BackButton style={styles.backButton} />
      <Text style={styles.title}>Settings</Text>

      <Text style={styles.sectionLabel}>Account</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/settings/personal-info')}
        style={styles.row}
      >
        <Text style={styles.rowLabel}>Personal info</Text>
        <Text style={styles.chevron}>›</Text>
      </Pressable>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Email</Text>
        <Text style={styles.rowValue}>{email}</Text>
      </View>
    </SafeAreaView>
  );
}
