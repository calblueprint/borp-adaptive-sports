import { StyleSheet } from 'react-native';
import colors from '@/styles/colors';
import { typography } from '@/styles/typography';

export default StyleSheet.create({
  group: { gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    backgroundColor: colors.controlFill,
  },
  play: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  remove: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
  label: { ...typography.p2, fontWeight: '600', color: colors.navy },
  duration: { ...typography.p3, color: colors.textSecondary },
  error: { ...typography.p2, color: colors.red },
  recordButton: { alignSelf: 'flex-start' },
  pressed: { opacity: 0.65 },
  disabled: { opacity: 0.5 },
});
