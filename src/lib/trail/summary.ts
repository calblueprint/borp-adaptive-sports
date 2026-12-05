import type { ElevationPair } from './elevationPreview';
import type { ElevationProfile } from './elevationProfile';
import type { RouteCoordinate } from './route';
import type { ElevationSource, TrailSession } from './trail';
import { buildElevationProfile } from './elevationProfile';
import { routeCoordinates } from './route';

/**
 * What the app shows after a session, from either the full route recorded
 * on this phone or the previews stored in Supabase.
 */
export type RouteSummary = {
  lengthMeters: number;
  route: RouteCoordinate[];
  // Null when the walk had too little elevation data to chart
  profile: ElevationProfile | null;
};

export function summaryFromSession(session: TrailSession): RouteSummary {
  return {
    lengthMeters: session.totalDistanceMeters,
    route: routeCoordinates(session.points),
    profile: buildElevationProfile(session.points),
  };
}

// The chart reads samples as evenly spaced, so previews are resampled
const PREVIEW_SAMPLES = 200;

/**
 * An elevation profile from a stored [distance, elevation] preview. The
 * preview keeps only the points where the slope changes, so this draws
 * straight lines between them at even spacing.
 */
export function profileFromPreview(
  pairs: ElevationPair[],
  absolute: boolean,
  gainMeters: number | null,
  source: ElevationSource,
): ElevationProfile | null {
  if (pairs.length < 2) return null;
  const sorted = [...pairs].sort((a, b) => a[0] - b[0]);
  const [startDistance] = sorted[0];
  const endDistance = sorted.at(-1)![0];
  const span = endDistance - startDistance;
  if (!(span > 0)) return null;

  // Distances start at 0, like a profile built from the full route
  const samples: { distance: number; elevation: number }[] = [];
  let segment = 0;
  for (let index = 0; index < PREVIEW_SAMPLES; index += 1) {
    const distance = startDistance + (span * index) / (PREVIEW_SAMPLES - 1);
    while (segment < sorted.length - 2 && sorted[segment + 1][0] < distance)
      segment += 1;
    const [d0, e0] = sorted[segment];
    const [d1, e1] = sorted[segment + 1];
    const t = d1 === d0 ? 0 : (distance - d0) / (d1 - d0);
    samples.push({
      distance: distance - startDistance,
      elevation: e0 + t * (e1 - e0),
    });
  }
  const elevations = samples.map(sample => sample.elevation);
  return {
    absolute,
    gainMeters: gainMeters ?? 0,
    maxElevation: Math.max(...elevations),
    minElevation: Math.min(...elevations),
    samples,
    source,
    totalDistanceMeters: span,
  };
}
