import type { SurveyDetails } from '~/api/supabase/queries/admin';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import Button from '@/components/Button/Button';
import { formatShortDate } from '@/lib/format';
import colors from '@/styles/colors';
import { sendSurveyToWordPress } from '~/api/supabase/queries/wordpress';
import { InfoRow, Section } from './components';
import styles from './styles';

// Where the survey stands on accessca.org, and the button that sends it to
// the website's review queue. BORP then accepts or rejects it in wp-admin
// under "Site Reviews in Process".
export function WebsiteSection({
  details,
  onSent,
}: {
  details: SurveyDetails;
  onSent: () => void;
}) {
  const { survey } = details;
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const sent = survey.wp_review_site_id !== null;
  const canSend = survey.status === 'submitted';

  const send = async () => {
    setSending(true);
    setError('');
    try {
      await sendSurveyToWordPress(details);
      onSent();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the survey.');
    } finally {
      setSending(false);
    }
  };

  const rows = [
    {
      label: 'Status',
      value: sent
        ? `In review on the website (status: ${survey.wp_status ?? 'review'})`
        : 'Not sent yet',
    },
    ...(sent
      ? [
          { label: 'Review copy', value: `Site #${survey.wp_review_site_id}` },
          { label: 'Sent', value: formatShortDate(survey.wp_sent_at) },
        ]
      : []),
  ];

  // The error from this attempt, or the one saved from the last attempt
  const shownError = error || survey.wp_error;

  return (
    <Section label="Access CA website">
      <View>
        {rows.map((row, index) => (
          <InfoRow
            key={row.label}
            label={row.label}
            value={row.value}
            divider={index > 0}
          />
        ))}
      </View>
      {!!shownError && (
        <Text selectable accessibilityRole="alert" style={styles.error}>
          {shownError}
        </Text>
      )}
      {canSend ? (
        <Button
          text={
            sending
              ? 'Sending…'
              : sent
                ? 'Send again (updates the review copy)'
                : 'Send to website'
          }
          icon={sending && <ActivityIndicator color={colors.white} />}
          onPress={() => void send()}
          disabled={sending}
        />
      ) : (
        <Text style={styles.empty}>
          Only submitted surveys can be sent to the website.
        </Text>
      )}
    </Section>
  );
}
