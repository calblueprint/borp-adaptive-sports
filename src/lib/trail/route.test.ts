import {
  fromPairs,
  isRoutePairs,
  MAX_PREVIEW_POINTS,
  regionForRoute,
  RouteCoordinate,
  routeCoordinates,
  routePreview,
  simplifyRoute,
  thumbnailPath,
} from '@/lib/trail/route';
import { sessionFrom, walk } from '@/lib/trail/testFixtures';

const METERS_PER_DEGREE = (6_371_000 * Math.PI) / 180;

/** A square loop of the given side, many points per side. */
function squareLoop(sideMeters: number, perSide: number): RouteCoordinate[] {
  const step = sideMeters / METERS_PER_DEGREE / perSide;
  const lngStep = step / Math.cos((37.8 * Math.PI) / 180);
  const out: RouteCoordinate[] = [];
  const corners = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  let lat = 37.8;
  let lng = -122.25;
  for (const [dLat, dLng] of corners) {
    for (let i = 0; i < perSide; i += 1) {
      out.push({ latitude: lat, longitude: lng });
      lat += dLat * step;
      lng += dLng * lngStep;
    }
  }
  out.push({ latitude: lat, longitude: lng });
  return out;
}

describe('routeCoordinates', () => {
  it('leaves out fixes too inaccurate to draw', () => {
    const points = walk({ lengthMeters: 10 });
    points[0] = { ...points[0], horizontalAccuracy: 500, latitude: 38 };
    const coordinates = routeCoordinates(points);
    expect(coordinates).toHaveLength(points.length - 1);
    expect(coordinates.every(c => c.latitude < 37.9)).toBe(true);
  });

  it('falls back to every fix when none is accurate', () => {
    const points = walk({ lengthMeters: 5 }).map(p => ({
      ...p,
      horizontalAccuracy: 100,
    }));
    expect(routeCoordinates(points)).toHaveLength(points.length);
  });
});

describe('simplifyRoute', () => {
  it('keeps the corners of a square and its first and last points', () => {
    const loop = squareLoop(200, 100);
    const simplified = simplifyRoute(loop, 10);
    expect(simplified.length).toBeLessThanOrEqual(10);
    expect(simplified[0]).toBe(loop[0]);
    expect(simplified.at(-1)).toBe(loop.at(-1));
    // A straight-sided square needs only its corners.
    expect(simplified.length).toBe(5);
  });

  it('returns short routes unchanged', () => {
    const loop = squareLoop(50, 2);
    expect(simplifyRoute(loop, 64)).toBe(loop);
  });

  it('handles a 10,000-fix walk', () => {
    const coordinates = routeCoordinates(walk({ lengthMeters: 10_000 }));
    const simplified = simplifyRoute(coordinates, MAX_PREVIEW_POINTS);
    expect(simplified.length).toBeLessThanOrEqual(MAX_PREVIEW_POINTS);
    expect(simplified.at(-1)).toEqual(coordinates.at(-1));
  });
});

describe('routePreview', () => {
  it('produces compact pairs that round-trip', () => {
    const session = sessionFrom(walk({ lengthMeters: 300 }));
    const preview = routePreview(session.points);
    expect(isRoutePairs(preview)).toBe(true);
    expect(preview.length).toBeLessThanOrEqual(MAX_PREVIEW_POINTS);
    const last = fromPairs(preview).at(-1)!;
    expect(last.latitude).toBeCloseTo(session.points.at(-1)!.latitude, 5);
  });

  it('rejects malformed stored routes', () => {
    expect(isRoutePairs([[1, 2]])).toBe(true);
    expect(isRoutePairs([[1]])).toBe(false);
    expect(isRoutePairs([[1, 'x']])).toBe(false);
    expect(isRoutePairs('nope')).toBe(false);
  });
});

describe('regionForRoute', () => {
  it('centres on the route with a minimum size', () => {
    const region = regionForRoute([{ latitude: 37.8, longitude: -122.25 }])!;
    expect(region.latitude).toBe(37.8);
    expect(region.latitudeDelta).toBeGreaterThan(0);
    expect(regionForRoute([])).toBeNull();
  });

  it('covers every point', () => {
    const loop = squareLoop(2_000, 10);
    const region = regionForRoute(loop)!;
    for (const c of loop) {
      expect(Math.abs(c.latitude - region.latitude)).toBeLessThanOrEqual(
        region.latitudeDelta / 2,
      );
      expect(Math.abs(c.longitude - region.longitude)).toBeLessThanOrEqual(
        region.longitudeDelta / 2,
      );
    }
  });
});

describe('thumbnailPath', () => {
  it('draws north up, inside the padded box', () => {
    // Due north walk: start at the bottom, end at the top.
    const coordinates = routeCoordinates(walk({ lengthMeters: 100 }));
    const path = thumbnailPath(coordinates, 64, 6)!;
    expect(path.start.y).toBeGreaterThan(path.end.y);
    expect(path.end.y).toBeCloseTo(6, 0);
    expect(path.start.y).toBeCloseTo(58, 0);
    // A straight north line is centred horizontally.
    expect(path.start.x).toBeCloseTo(32, 0);
    expect(path.d.startsWith('M')).toBe(true);
  });

  it('keeps a square square', () => {
    const path = thumbnailPath(squareLoop(200, 4), 100, 10)!;
    const numbers = path.d.match(/-?\d+(\.\d+)?/g)!.map(Number);
    const xs = numbers.filter((_, i) => i % 2 === 0);
    const ys = numbers.filter((_, i) => i % 2 === 1);
    const width = Math.max(...xs) - Math.min(...xs);
    const height = Math.max(...ys) - Math.min(...ys);
    expect(width).toBeCloseTo(80, 0);
    expect(height).toBeCloseTo(80, 0);
  });

  it('draws a stationary route as a dot', () => {
    const path = thumbnailPath(
      [
        { latitude: 37.8, longitude: -122.25 },
        { latitude: 37.8, longitude: -122.25 },
      ],
      64,
      6,
    )!;
    expect(path.end).toEqual({ x: 32, y: 32 });
  });

  it('returns null for no points', () => {
    expect(thumbnailPath([], 64, 6)).toBeNull();
  });
});
