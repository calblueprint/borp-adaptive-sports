import { isUsableForDistance, TrailPoint } from '@/lib/trail/trail';

/** One map coordinate, in the shape react-native-maps expects. */
export type RouteCoordinate = { latitude: number; longitude: number };

/** A compact [latitude, longitude] pair, for storage and upload. */
export type RoutePair = [number, number];

/** Most points kept in a route preview (thumbnails and session lists). */
export const MAX_PREVIEW_POINTS = 64;
/** Most points drawn on the full map. Apple Maps slows past a few thousand. */
export const MAX_MAP_POINTS = 2_000;

const METERS_PER_DEGREE_LATITUDE = (6_371_000 * Math.PI) / 180;

/**
 * The coordinates to draw for a session. Fixes too inaccurate to move the
 * travelled distance are left out, so a bad first fix does not draw a spike.
 * If no fix is accurate enough, every fix is used rather than drawing nothing.
 */
export function routeCoordinates(points: TrailPoint[]): RouteCoordinate[] {
  const usable = points.filter(isUsableForDistance);
  return (usable.length > 0 ? usable : points).map(point => ({
    latitude: point.latitude,
    longitude: point.longitude,
  }));
}

export function toPairs(coordinates: RouteCoordinate[]): RoutePair[] {
  return coordinates.map(({ latitude, longitude }) => [
    Math.round(latitude * 1e6) / 1e6,
    Math.round(longitude * 1e6) / 1e6,
  ]);
}

export function fromPairs(pairs: RoutePair[]): RouteCoordinate[] {
  return pairs.map(([latitude, longitude]) => ({ latitude, longitude }));
}

export function isRoutePairs(value: unknown): value is RoutePair[] {
  return (
    Array.isArray(value) &&
    value.every(
      pair =>
        Array.isArray(pair) &&
        pair.length === 2 &&
        pair.every(n => typeof n === 'number' && Number.isFinite(n)),
    )
  );
}

/** Local flat x/y in metres around a reference latitude. */
function projector(referenceLatitude: number) {
  const metersPerDegreeLongitude =
    METERS_PER_DEGREE_LATITUDE * Math.cos((referenceLatitude * Math.PI) / 180);
  return (coordinate: RouteCoordinate) => ({
    x: coordinate.longitude * metersPerDegreeLongitude,
    y: coordinate.latitude * METERS_PER_DEGREE_LATITUDE,
  });
}

/** Distance in metres from p to the segment a–b, on the flat projection. */
function distanceToSegment(
  p: { x: number; y: number },
  a: { x: number; y: number },
  b: { x: number; y: number },
) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t =
    lengthSquared === 0
      ? 0
      : Math.max(
          0,
          Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared),
        );
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Indices kept by Douglas–Peucker at the given tolerance in metres. */
function douglasPeucker(
  projected: { x: number; y: number }[],
  toleranceMeters: number,
) {
  const keep = new Array<boolean>(projected.length).fill(false);
  keep[0] = true;
  keep[projected.length - 1] = true;
  // Iterative, so a 10,000-fix walk cannot overflow the stack.
  const stack: [number, number][] = [[0, projected.length - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop()!;
    let farthest = -1;
    let farthestDistance = toleranceMeters;
    for (let index = start + 1; index < end; index += 1) {
      const distance = distanceToSegment(
        projected[index],
        projected[start],
        projected[end],
      );
      if (distance > farthestDistance) {
        farthest = index;
        farthestDistance = distance;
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
 * The route with at most maxPoints coordinates, keeping its shape: the
 * tolerance grows until the simplified line fits. The first and last
 * coordinates are always kept, so the end marker stays where the walk ended.
 */
export function simplifyRoute(
  coordinates: RouteCoordinate[],
  maxPoints: number,
): RouteCoordinate[] {
  if (coordinates.length <= Math.max(2, maxPoints)) return coordinates;
  const project = projector(coordinates[0].latitude);
  const projected = coordinates.map(project);
  let toleranceMeters = 0.5;
  for (;;) {
    const keep = douglasPeucker(projected, toleranceMeters);
    const kept = coordinates.filter((_, index) => keep[index]);
    if (kept.length <= maxPoints) return kept;
    toleranceMeters *= 1.5;
  }
}

/** The short preview stored with each session summary and uploaded. */
export function routePreview(points: TrailPoint[]): RoutePair[] {
  return toPairs(simplifyRoute(routeCoordinates(points), MAX_PREVIEW_POINTS));
}

export type MapRegion = {
  latitude: number;
  latitudeDelta: number;
  longitude: number;
  longitudeDelta: number;
};

/** Smallest region shown, about 150 m tall, so a short walk is not a dot. */
const MIN_REGION_DELTA_DEGREES = 0.0015;

/** A map region that fits the whole route with a margin around it. */
export function regionForRoute(
  coordinates: RouteCoordinate[],
  paddingRatio = 0.25,
): MapRegion | null {
  if (coordinates.length === 0) return null;
  const latitudes = coordinates.map(c => c.latitude);
  const longitudes = coordinates.map(c => c.longitude);
  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);
  const scale = 1 + paddingRatio * 2;
  return {
    latitude: (minLatitude + maxLatitude) / 2,
    latitudeDelta: Math.max(
      (maxLatitude - minLatitude) * scale,
      MIN_REGION_DELTA_DEGREES,
    ),
    longitude: (minLongitude + maxLongitude) / 2,
    longitudeDelta: Math.max(
      (maxLongitude - minLongitude) * scale,
      MIN_REGION_DELTA_DEGREES,
    ),
  };
}

export type ThumbnailPath = {
  /** SVG path data for the route line. */
  d: string;
  end: { x: number; y: number };
  start: { x: number; y: number };
};

/**
 * Projects a route into a size × size box, keeping its true proportions
 * (north up, a metre is the same length both ways) and centring it.
 */
export function thumbnailPath(
  coordinates: RouteCoordinate[],
  size: number,
  padding: number,
): ThumbnailPath | null {
  if (coordinates.length === 0) return null;
  const project = projector(
    coordinates.reduce((sum, c) => sum + c.latitude, 0) / coordinates.length,
  );
  const projected = coordinates.map(project);
  const xs = projected.map(p => p.x);
  const ys = projected.map(p => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY);
  const inner = size - padding * 2;
  // A route with no extent (standing still) draws as a dot in the centre.
  const scale = span > 0 ? inner / span : 0;
  const offsetX = padding + (inner - (maxX - minX) * scale) / 2;
  const offsetY = padding + (inner - (maxY - minY) * scale) / 2;
  const round = (n: number) => Math.round(n * 10) / 10;
  const toScreen = (p: { x: number; y: number }) => ({
    x: round(offsetX + (p.x - minX) * scale),
    // Screen y grows downward, so north (larger y) goes to the top.
    y: round(offsetY + (maxY - p.y) * scale),
  });
  const screen = projected.map(toScreen);
  const d = screen
    .map((p, index) => `${index === 0 ? 'M' : 'L'}${p.x} ${p.y}`)
    .join(' ');
  return { d, end: screen.at(-1)!, start: screen[0] };
}
