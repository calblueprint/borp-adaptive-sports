import { StyleSheet } from 'react-native';
import colors from '@/styles/colors';

export default StyleSheet.create({
  summary: { gap: 16 },
  stats: { flexDirection: 'row', gap: 12 },
  stat: {
    flex: 1,
    gap: 4,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.controlFill,
  },
  statLabel: { fontSize: 13, fontWeight: '600', color: colors.textTertiary },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: colors.black,
  },
  block: { gap: 8 },
  blockTitle: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.095,
    color: colors.textTertiary,
  },
  note: { fontSize: 14, color: colors.textSecondary },
  slopeRow: {
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    color: colors.black,
    paddingVertical: 4,
  },
});
