import {
  elevationPreview,
  MAX_ELEVATION_PREVIEW_POINTS,
  simplifyProfile,
} from '@/lib/trail/elevationPreview';
import { buildElevationProfile } from '@/lib/trail/elevationProfile';
import { piecewiseGrade, sessionFrom, walk } from '@/lib/trail/testFixtures';
import { gunzipTrack, gzipTrack } from '@/lib/trail/trackFile';

// Flat, then a short 12% pitch, then flat: the pitch must survive.
const pitch = piecewiseGrade([
  { grade: 0, length: 400 },
  { grade: 0.12, length: 20 },
  { grade: 0, length: 400 },
]);

describe('elevationPreview', () => {
  const points = walk({ lengthMeters: 820, relativeAltitude: pitch });

  it('fits in the preview budget and matches the full profile', () => {
    const preview = elevationPreview(points)!;
    const profile = buildElevationProfile(points)!;
    expect(preview.pairs.length).toBeLessThanOrEqual(
      MAX_ELEVATION_PREVIEW_POINTS,
    );
    expect(preview.source).toBe('barometer');
    expect(preview.gainMeters).toBeCloseTo(profile.gainMeters, 0);
    expect(preview.pairs[0][0]).toBeCloseTo(profile.samples[0].distance, 0);
    expect(preview.pairs.at(-1)![0]).toBeCloseTo(
      profile.samples.at(-1)!.distance,
      0,
    );
  });

  it('keeps a short steep pitch', () => {
    const preview = elevationPreview(points)!;
    const start = preview.pairs[0][1];
    const end = preview.pairs.at(-1)![1];
    expect(end - start).toBeGreaterThan(2);
    // Points either side of the pitch, so its slope can be read back.
    expect(preview.pairs.some(([d]) => d > 380 && d < 410)).toBe(true);
    expect(preview.pairs.some(([d]) => d > 410 && d < 440)).toBe(true);
  });

  it('is null without elevation data', () => {
    const flat = walk({ altitude: () => null, lengthMeters: 50 });
    expect(elevationPreview(flat)).toBeNull();
  });
});

describe('simplifyProfile', () => {
  it('returns short profiles unchanged', () => {
    const samples = [
      { distance: 0, elevation: 0 },
      { distance: 1, elevation: 1 },
    ];
    expect(simplifyProfile(samples, 100)).toBe(samples);
  });
});

describe('gzipTrack / gunzipTrack', () => {
  it('round-trips a session and compresses it', () => {
    const session = sessionFrom(
      walk({ lengthMeters: 2_000, relativeAltitude: pitch }),
    );
    const bytes = gzipTrack(session);
    const decoded = gunzipTrack(bytes)!;
    expect(decoded.points).toHaveLength(session.points.length);
    expect(decoded.points.at(-1)!.latitude).toBeCloseTo(
      session.points.at(-1)!.latitude,
      6,
    );
    const rawBytes = JSON.stringify(session).length;
    expect(bytes.byteLength).toBeLessThan(rawBytes / 4);
  });

  it('returns null for a damaged file', () => {
    expect(gunzipTrack(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});
