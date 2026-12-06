import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import BackButton from '@/components/BackButton/BackButton';
import Button from '@/components/Button/Button';
import TextField from '@/components/TextField/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { normalizePhone } from '@/features/profile/ProfileForm';
import { useProfile } from '@/features/profile/ProfileProvider';
import { useProfilePictureUrl } from '@/features/profile/useProfilePictureUrl';
import CameraLarge from '@/icons/camera-large.svg';
import { uploadProfilePicture } from '~/api/supabase/queries/profilePictures';
import { updateProfile } from '~/api/supabase/queries/profiles';
import fillerImage from '~/assets/default-profile-account.png';
import styles from './styles';

export default function PersonalInfoScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { profile, reload } = useProfile();
  const [name, setName] = useState(profile?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone_number ?? '');
  const [picked, setPicked] = useState<{
    uri: string;
    mimeType: string;
  } | null>(null);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const email = session?.user.email ?? profile?.email ?? '';
  const savedPictureUrl = useProfilePictureUrl(profile?.profile_picture);

  // Save stays gray until something is different from what's stored
  const dirty =
    name !== (profile?.name ?? '') ||
    phone !== (profile?.phone_number ?? '') ||
    picked !== null ||
    removed;

  const hasPicture =
    picked !== null || (!removed && !!profile?.profile_picture);
  const pictureSource = picked
    ? { uri: picked.uri }
    : !removed && savedPictureUrl
      ? { uri: savedPictureUrl }
      : fillerImage;

  function choose(result: ImagePicker.ImagePickerResult) {
    if (result.canceled) return;
    const asset = result.assets[0];
    setPicked({ uri: asset.uri, mimeType: asset.mimeType ?? 'image/jpeg' });
    setRemoved(false);
  }

  async function takePhoto() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Camera access needed',
        'Allow camera access in Settings to take a photo.',
      );
      return;
    }
    choose(await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] }));
  }

  async function chooseFromLibrary() {
    choose(
      await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        preferredAssetRepresentationMode:
          ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      }),
    );
  }

  function changePicture() {
    Alert.alert('Profile photo', undefined, [
      { text: 'Take photo', onPress: () => void takePhoto() },
      { text: 'Choose from library', onPress: () => void chooseFromLibrary() },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  function removePicture() {
    Alert.alert(
      'Remove photo?',
      'Your profile picture will be removed when you save.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            setPicked(null);
            setRemoved(true);
          },
        },
      ],
    );
  }

  async function save() {
    if (busy || !profile || !dirty) return;
    setError(null);
    if (!name.trim()) {
      setError('Enter your name.');
      return;
    }
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      setError('Enter a valid phone number, for example 510-555-0123.');
      return;
    }
    setBusy(true);
    try {
      const newPath = picked
        ? await uploadProfilePicture(profile.id, picked.uri, picked.mimeType)
        : null;
      await updateProfile(profile.id, {
        name: name.trim(),
        phone_number: normalizedPhone,
        ...(newPath
          ? { profile_picture: newPath }
          : removed
            ? { profile_picture: null }
            : {}),
      });
      // Go back first, then refresh, so nothing rebuilds the screens in between
      if (router.canGoBack()) router.back();
      else router.replace('/settings');
      reload();
    } catch (e) {
      console.warn('Could not save profile', e);
      setError('Unable to save. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <BackButton style={styles.backButton} />
        <Text style={styles.title}>Personal info</Text>

        <View style={styles.pictureWrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change profile picture"
            disabled={busy}
            onPress={changePicture}
          >
            <Image source={pictureSource} style={styles.profilePicture} />
            <View style={styles.cameraBadge}>
              <CameraLarge width={14} height={14} />
            </View>
          </Pressable>
        </View>
        {hasPicture && (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={removePicture}
          >
            <Text style={styles.removeText}>Remove photo</Text>
          </Pressable>
        )}

        <View style={styles.fields}>
          <TextField
            label="Name"
            value={name}
            onChangeText={setName}
            autoComplete="name"
            autoCapitalize="words"
            editable={!busy}
          />
          <TextField
            label="Phone number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            autoComplete="tel"
            editable={!busy}
          />
          <TextField
            label="Email"
            helper="To change your email, contact BORP."
            readOnly
            value={email}
          />
        </View>

        {error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          text={busy ? 'Saving…' : 'Save'}
          disabled={busy || !dirty}
          onPress={() => void save()}
        />
      </View>
    </SafeAreaView>
  );
}
