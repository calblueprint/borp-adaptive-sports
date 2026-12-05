import {
  assessAim,
  cameraElevationDegrees,
  formatDistanceIn,
  formatElapsed,
  formatFeetInches,
  formatLength,
  gravityFromMotion,
  groundDistanceFromAim,
  metersFromFeetInches,
  Vector3,
} from './measure';

const G = 9.81;

/** Gravity in the phone's axes when the camera points this far above the horizon. */
function gravityForElevation(degrees: number): Vector3 {
  const radians = (degrees * Math.PI) / 180;
  // Upright portrait (camera level) has gravity along −y; tipping the camera
  // down moves gravity into −z.
  return { x: 0, y: -G * Math.cos(radians), z: G * Math.sin(radians) };
}

describe('cameraElevationDegrees', () => {
  it('is 0 with the phone upright and −90 lying face up', () => {
    expect(cameraElevationDegrees({ x: 0, y: -G, z: 0 })).toBeCloseTo(0);
    expect(cameraElevationDegrees({ x: 0, y: 0, z: -G })).toBeCloseTo(-90);
  });

  it('round-trips an aim angle', () => {
    expect(cameraElevationDegrees(gravityForElevation(-35))).toBeCloseTo(-35);
  });

  it('ignores rolling the phone around the camera axis', () => {
    const tilted = { x: -G * 0.5, y: -G * 0.6, z: -G * 0.3 };
    const angle = cameraElevationDegrees(tilted)!;
    const rolled = { x: -G * 0.6, y: -G * 0.5, z: -G * 0.3 };
    expect(cameraElevationDegrees(rolled)).toBeCloseTo(angle);
  });

  it('is null for a zero vector', () => {
    expect(cameraElevationDegrees({ x: 0, y: 0, z: 0 })).toBeNull();
  });
});

describe('gravityFromMotion', () => {
  it('subtracts the user acceleration', () => {
    expect(
      gravityFromMotion({ x: 1, y: 1, z: 1 }, { x: 1, y: -9, z: 2 }),
    ).toEqual({ x: 0, y: -10, z: 1 });
  });

  it('falls back to the raw reading, or null', () => {
    expect(gravityFromMotion(null, { x: 0, y: -G, z: 0 })).toEqual({
      x: 0,
      y: -G,
      z: 0,
    });
    expect(gravityFromMotion({ x: 0, y: 0, z: 0 }, null)).toBeNull();
  });
});

describe('groundDistanceFromAim', () => {
  it('is the height at 45° below the horizon', () => {
    expect(groundDistanceFromAim(1.2, -45)).toBeCloseTo(1.2);
  });

  it('matches height / tan(angle)', () => {
    // 1.2 m high, far edge 1.5 m away: atan(1.2 / 1.5) = 38.66° down
    const angle = (Math.atan(1.2 / 1.5) * 180) / Math.PI;
    expect(groundDistanceFromAim(1.2, -angle)).toBeCloseTo(1.5);
  });

  it('refuses aims at or above the horizon, too shallow, or straight down', () => {
    expect(groundDistanceFromAim(1.2, 5)).toBeNull();
    expect(groundDistanceFromAim(1.2, 0)).toBeNull();
    expect(groundDistanceFromAim(1.2, -3)).toBeNull();
    expect(groundDistanceFromAim(1.2, -89)).toBeNull();
  });

  it('refuses a missing or negative height', () => {
    expect(groundDistanceFromAim(0, -45)).toBeNull();
    expect(groundDistanceFromAim(-1, -45)).toBeNull();
    expect(groundDistanceFromAim(NaN, -45)).toBeNull();
  });
});

describe('assessAim', () => {
  it('averages a steady window', () => {
    const samples = [-40.1, -40, -39.9, -40].map(gravityForElevation);
    const result = assessAim(samples)!;
    expect(result.elevationDegrees).toBeCloseTo(-40, 1);
    expect(result.steady).toBe(true);
  });

  it('is not steady while the phone moves', () => {
    const samples = [-30, -40, -50, -35].map(gravityForElevation);
    expect(assessAim(samples)!.steady).toBe(false);
  });

  it('needs at least two samples', () => {
    expect(assessAim([gravityForElevation(-40)])).toBeNull();
  });
});

describe('metersFromFeetInches', () => {
  it('combines feet and inches', () => {
    expect(metersFromFeetInches('3', '6')).toBeCloseTo(1.0668);
    expect(metersFromFeetInches('', '36')).toBeCloseTo(0.9144);
    expect(metersFromFeetInches('4', '')).toBeCloseTo(1.2192);
    expect(metersFromFeetInches(' 2.5 ', '0')).toBeCloseTo(0.762);
  });

  it('rejects empty, zero, negative, non-numeric and huge values', () => {
    expect(metersFromFeetInches('', '')).toBeNull();
    expect(metersFromFeetInches('0', '0')).toBeNull();
    expect(metersFromFeetInches('-3', '0')).toBeNull();
    expect(metersFromFeetInches('three', '')).toBeNull();
    expect(metersFromFeetInches('200', '')).toBeNull();
  });
});

describe('formatting', () => {
  it('formats widths to the inch', () => {
    expect(formatFeetInches(1.0668)).toBe('3 ft 6 in');
    expect(formatFeetInches(0.9144)).toBe('3 ft');
    expect(formatFeetInches(0.2)).toBe('8 in');
    // 11.6 in rounds up to a whole foot, not "0 ft 12 in"
    expect(formatFeetInches(0.29464)).toBe('1 ft');
  });

  it('formats lengths in miles or feet', () => {
    expect(formatLength(515)).toBe('0.32 mi (515 m)');
    expect(formatLength(30)).toBe('98 ft (30 m)');
    expect(formatDistanceIn(145)).toBe('476 ft in');
    expect(formatDistanceIn(161)).toBe('0.10 mi in');
  });

  it('formats elapsed time', () => {
    expect(formatElapsed(0)).toBe('0:00');
    expect(formatElapsed(245_000)).toBe('4:05');
    expect(formatElapsed(3_729_000)).toBe('1:02:09');
    expect(formatElapsed(-5)).toBe('0:00');
  });
});
