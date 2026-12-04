import type { ReactNode } from 'react';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import BackButton from '@/components/BackButton/BackButton';
import Button from '@/components/Button/Button';
import ChevronRight from '@/icons/chevron-right.svg';
import MagnifyingGlass from '@/icons/magnifying-glass.svg';
import colors from '@/styles/colors';
import { signAdminFile } from '~/api/supabase/queries/admin';
import styles from './styles';

// Back button, then the screen title and an optional gray line under it
export function ScreenTop({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.top}>
      <BackButton style={styles.backButton} />
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
    </View>
  );
}

export function Section({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionLabel}>
        {label}
      </Text>
      {children}
    </View>
  );
}

export function LoadState({
  loading,
  error,
  reload,
}: {
  loading: boolean;
  error: string | null;
  reload: () => void;
}) {
  if (loading)
    return (
      <ActivityIndicator
        accessibilityLabel="Loading"
        color={colors.black}
        style={styles.loading}
      />
    );
  if (!error) return null;
  return (
    <View style={styles.loadError}>
      <Text accessibilityRole="alert" style={styles.error}>
        {error}
      </Text>
      <Button text="Try again" onPress={reload} />
    </View>
  );
}

export function SearchBar({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
}) {
  return (
    <View style={styles.search}>
      <MagnifyingGlass width={16} height={16} />
      <TextInput
        style={styles.searchInput}
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        value={value}
        onChangeText={onChange}
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
        returnKeyType="search"
      />
    </View>
  );
}

// Switches between views of the same list
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segments} accessibilityRole="tablist">
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.segmentSelected]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.segmentText,
                selected && styles.segmentTextSelected,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// A trail or survey in a list: thumbnail, title, a status line, chevron.
// `lead` is the part of the status line that needs the admin's attention and
// shows in navy, like "Not surveyed" or "Submitted".
export function ListRow({
  title,
  lead,
  meta,
  divider,
  onPress,
}: {
  title: string;
  lead?: string;
  meta?: string;
  divider: boolean;
  onPress: () => void;
}) {
  const parts = [lead, meta].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${title}, ${parts}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {divider && <View style={styles.rowDivider} />}
      <View style={styles.thumb} />
      <View style={styles.rowText}>
        <Text numberOfLines={1} style={styles.rowTitle}>
          {title}
        </Text>
        <Text numberOfLines={1} style={styles.rowMeta}>
          {lead && <Text style={styles.rowMetaLead}>{lead}</Text>}
          {lead && meta ? ' · ' : ''}
          {meta}
        </Text>
      </View>
      <ChevronRight width={16} height={16} />
    </Pressable>
  );
}

// A label with its value on the right, or under it when `stacked`
export function InfoRow({
  label,
  value,
  divider,
  stacked = false,
}: {
  label: string;
  value: string;
  divider: boolean;
  stacked?: boolean;
}) {
  return (
    <View
      style={[
        styles.infoRow,
        stacked && styles.infoRowStacked,
        divider && styles.infoDivider,
      ]}
    >
      <Text
        selectable
        style={stacked ? styles.infoLabelSmall : styles.infoLabel}
      >
        {label}
      </Text>
      <Text
        selectable
        style={[styles.infoValue, stacked && styles.infoValueStacked]}
      >
        {value}
      </Text>
    </View>
  );
}

// A survey photo. Photos are private, so each one is loaded on tap through a
// short-lived signed link.
export function PhotoTile({
  path,
  uploaded,
  caption,
}: {
  path: string;
  uploaded: boolean;
  caption?: string;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const load = async () => {
    setBusy(true);
    setError(false);
    try {
      setUrl(await signAdminFile('photos', path));
    } catch (cause) {
      console.error('Failed to sign photo link', cause);
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  if (url)
    return (
      <View style={styles.photo}>
        <Image
          source={{ uri: url }}
          accessibilityLabel={caption ? `Photo: ${caption}` : 'Survey photo'}
          resizeMode="cover"
          style={styles.photoImage}
          onError={() => {
            setUrl(null);
            setError(true);
          }}
        />
      </View>
    );

  return (
    <Pressable
      accessibilityRole="button"
      disabled={!uploaded || busy}
      onPress={() => void load()}
      style={({ pressed }) => [styles.photo, pressed && styles.pressed]}
    >
      {busy ? (
        <ActivityIndicator color={colors.black} />
      ) : (
        <Text style={styles.photoText}>
          {!uploaded
            ? 'Not uploaded yet'
            : error
              ? 'Couldn’t load. Tap to retry'
              : 'Tap to load photo'}
        </Text>
      )}
      {!!caption && <Text style={styles.photoCaption}>{caption}</Text>}
    </Pressable>
  );
}

// A recorded trail track. Opens the track file through a short-lived link.
export function TrackRow({
  title,
  meta,
  path,
  divider,
}: {
  title: string;
  meta: string;
  path: string;
  divider: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const open = async () => {
    setBusy(true);
    setError(false);
    try {
      await Linking.openURL(await signAdminFile('trail-tracks', path));
    } catch (cause) {
      console.error('Failed to open track', cause);
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens the recorded track file"
      disabled={busy}
      onPress={() => void open()}
      style={({ pressed }) => [
        styles.infoRow,
        divider && styles.infoDivider,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.rowText}>
        <Text style={styles.infoLabelSmall}>{title}</Text>
        <Text style={styles.rowMeta}>{meta}</Text>
        {error && (
          <Text style={styles.smallError}>
            Couldn’t open this track. Try again.
          </Text>
        )}
      </View>
      {busy ? (
        <ActivityIndicator color={colors.black} />
      ) : (
        <ChevronRight width={16} height={16} />
      )}
    </Pressable>
  );
}
