import { StyleSheet } from 'react-native';
import colors from '@/styles/colors';

// Shared by the slope and width tools on the session screen. Kept plain on
// purpose: the sprint is about collecting the numbers, not the final design.
export default StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.fieldFill,
  },
  title: { fontSize: 17, fontWeight: '600', color: colors.black },
  body: { fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  guideline: { fontSize: 13, color: colors.textSecondary },
  guidelineStrong: { fontWeight: '600', color: colors.black },

  readout: { alignItems: 'center', gap: 2, paddingVertical: 8 },
  readoutValue: {
    fontSize: 40,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: colors.black,
  },
  readoutWaiting: { color: colors.lightGray },
  readoutLabel: { fontSize: 13, color: colors.textSecondary },
  readoutRow: { flexDirection: 'row', justifyContent: 'space-around' },

  status: { fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
  warning: { fontSize: 13, color: colors.red, textAlign: 'center' },
  saved: { fontSize: 15, fontWeight: '600', color: colors.success },

  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actions: { flexDirection: 'row', gap: 16, alignItems: 'center' },

  modes: { flexDirection: 'row', gap: 8 },
  mode: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    justifyContent: 'center',
    backgroundColor: colors.controlFill,
  },
  modeSelected: { backgroundColor: colors.black },
  modeText: { fontSize: 14, fontWeight: '500', color: colors.black },
  modeTextSelected: { color: colors.white },
  pressed: { opacity: 0.7 },

  input: {
    minWidth: 64,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.white,
    fontSize: 17,
    color: colors.black,
    textAlign: 'center',
  },
  inputLabel: { fontSize: 15, color: colors.black },

  camera: { height: 280, borderRadius: 12, overflow: 'hidden' },
  crosshair: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crosshairH: {
    position: 'absolute',
    width: 48,
    height: 2,
    backgroundColor: '#FFFFFF',
  },
  crosshairV: {
    position: 'absolute',
    width: 2,
    height: 48,
    backgroundColor: '#FFFFFF',
  },
  cameraReadout: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  cameraReadoutText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
