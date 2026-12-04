import { StyleSheet } from 'react-native';
import colors from '@/styles/colors';

// Matches the admin frames in Figma (Trails, One trail, Surveys, Review a
// survey), using the same title and section styles as the survey review screen
export default StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  content: { paddingHorizontal: 24, paddingBottom: 48 },
  sections: { gap: 36, paddingBottom: 12 },

  // Back button, title and subtitle at the top of each screen
  top: { gap: 12 },
  backButton: { marginTop: 8 },
  heading: { gap: 6 },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
    letterSpacing: -0.4,
    color: colors.black,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
    letterSpacing: -0.23,
    color: colors.textSecondary,
  },

  section: { gap: 8 },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.08,
    color: colors.textTertiary,
  },
  fields: { gap: 16 },
  fieldRow: { flexDirection: 'row', gap: 10 },
  fieldHalf: { flex: 1 },

  // Search bar and segmented control
  filters: { gap: 12 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.controlFill,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 15,
    letterSpacing: -0.23,
    color: colors.black,
  },
  segments: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 12,
    backgroundColor: colors.controlFill,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 9,
  },
  segmentSelected: {
    backgroundColor: colors.white,
    boxShadow: '0px 1px 4px rgba(0, 0, 0, 0.1)',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: -0.08,
    color: colors.textSecondary,
  },
  segmentTextSelected: { fontWeight: '600', color: colors.black },

  // List row with a square thumbnail (trails, surveys)
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  rowDivider: {
    position: 'absolute',
    top: 0,
    left: 70,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.hairline,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: colors.mapLand,
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    letterSpacing: -0.43,
    color: colors.black,
  },
  rowMeta: {
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.23,
    color: colors.textSecondary,
  },
  rowMetaLead: { color: colors.navy },
  pressed: { opacity: 0.6 },

  // Label and value row (survey info, answers)
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 56,
    paddingVertical: 14,
  },
  infoRowStacked: { flexDirection: 'column', alignItems: 'flex-start', gap: 4 },
  infoDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  infoLabel: {
    flex: 1,
    fontSize: 17,
    letterSpacing: -0.43,
    color: colors.black,
  },
  infoLabelSmall: {
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.23,
    color: colors.black,
  },
  infoValue: {
    flexShrink: 1,
    fontSize: 15,
    letterSpacing: -0.23,
    color: colors.textSecondary,
    textAlign: 'right',
  },
  infoValueStacked: { textAlign: 'left' },

  note: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.controlFill,
  },
  noteText: { fontSize: 15, letterSpacing: -0.23, color: colors.black },

  pinDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },

  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photo: {
    width: '48%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.controlFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  photoImage: { width: '100%', height: '100%' },
  photoText: {
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.23,
    color: colors.black,
    textAlign: 'center',
  },
  photoCaption: {
    fontSize: 13,
    letterSpacing: -0.08,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  empty: {
    fontSize: 15,
    letterSpacing: -0.23,
    color: colors.textSecondary,
    paddingVertical: 12,
  },
  loading: { paddingVertical: 24 },
  loadError: { gap: 12, paddingVertical: 12 },
  error: { fontSize: 15, letterSpacing: -0.23, color: colors.red },
  smallError: { fontSize: 13, color: colors.red },
});
