import {
  buildElevationProfile,
  ProfileSample,
} from '@/lib/trail/elevationProfile';
import { ElevationSource, TrailPoint } from '@/lib/trail/trail';

/** Most points kept in an elevation preview. */
export const MAX_ELEVATION_PREVIEW_POINTS = 100;

/** A compact [distanceMeters, elevationMeters] pair. */
export type ElevationPair = [number, number];

/**
 * A small elevation profile for lists and sparklines, so they never need the
 * full track. It comes from the same smoothed profile the app charts.
 */
export type ElevationPreview = {
  /** True when elevations are above sea level, false when relative to start. */
  absolute: boolean;
  gainMeters: number;
  maxElevation: number;
  pairs: ElevationPair[];
  source: ElevationSource;
};

/** Vertical gap in metres between a sample and the line from a to b. */
function verticalGap(p: ProfileSample, a: ProfileSample, b: ProfileSample) {
  const span = b.distance - a.distance;
  const t = span === 0 ? 0 : (p.distance - a.distance) / span;
  return Math.abs(
    p.elevation - (a.elevation + t * (b.elevation - a.elevation)),
  );
}

/** Indices kept by Douglas–Peucker, measuring error vertically. */
function keepIndices(samples: ProfileSample[], toleranceMeters: number) {
  const keep = new Array<boolean>(samples.length).fill(false);
  keep[0] = true;
  keep[samples.length - 1] = true;
  const stack: [number, number][] = [[0, samples.length - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop()!;
    let farthest = -1;
    let farthestGap = toleranceMeters;
    for (let index = start + 1; index < end; index += 1) {
      const gap = verticalGap(samples[index], samples[start], samples[end]);
      if (gap > farthestGap) {
        farthest = index;
        farthestGap = gap;
      }
    }
    if (farthest !== -1) {
      keep[farthest] = true;
      stack.push([start, farthest], [farthest, end]);
    }
  }
  return keep;
}

/**
 * At most maxPoints samples, keeping the ones where the slope changes most,
 * so a short steep pitch survives where every-Nth sampling could skip it.
 */
export function simplifyProfile(
  samples: ProfileSample[],
  maxPoints: number,
): ProfileSample[] {
  if (samples.length <= Math.max(2, maxPoints)) return samples;
  let toleranceMeters = 0.05;
  for (;;) {
    const keep = keepIndices(samples, toleranceMeters);
    const kept = samples.filter((_, index) => keep[index]);
    if (kept.length <= maxPoints) return kept;
    toleranceMeters *= 1.5;
  }
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** The preview for a session, or null if it has too little elevation data. */
export function elevationPreview(
  points: TrailPoint[],
): ElevationPreview | null {
  const profile = buildElevationProfile(points);
  if (!profile) return null;
  return {
    absolute: profile.absolute,
    gainMeters: round1(profile.gainMeters),
    maxElevation: round1(profile.maxElevation),
    pairs: simplifyProfile(profile.samples, MAX_ELEVATION_PREVIEW_POINTS).map(
      ({ distance, elevation }) => [round1(distance), round1(elevation)],
    ),
    source: profile.source,
  };
}
