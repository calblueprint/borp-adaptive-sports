import { StyleSheet } from 'react-native';
import colors from '@/styles/colors';
import { typography } from '@/styles/typography';

export default StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  backButton: { marginLeft: 20 },
  title: {
    ...typography.h2,
    color: colors.black,
    paddingHorizontal: 20,
    marginVertical: 12,
  },
  grid: { padding: 16, gap: 16 },
  gridRow: { justifyContent: 'space-between' },
  gridCard: { width: '48%' },
  rowCard: { width: 160 },

  card: { gap: 4 },
  cardImage: { width: '100%', height: 110, borderRadius: 16 },
  heartButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardName: { ...typography.p2, fontWeight: '600', color: colors.black },
  cardMeta: { ...typography.p3, color: colors.gray },

  section: { gap: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
  },
  sectionTitle: { ...typography.h3, color: colors.black },
  chevron: { ...typography.h3, color: colors.gray },
  rowContent: { gap: 12 },
  empty: { ...typography.p2, color: colors.gray },
  error: { ...typography.p2, color: colors.red },
});
