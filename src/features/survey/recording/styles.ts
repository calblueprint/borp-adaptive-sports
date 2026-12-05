import { StyleSheet } from 'react-native';
import colors from '@/styles/colors';

export default StyleSheet.create({
  bar: {
    gap: 6,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.controlFill,
  },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.red,
  },
  barText: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: colors.black,
  },
  barNote: { fontSize: 13, color: colors.textSecondary },
  barError: { fontSize: 13, color: colors.red },
});
