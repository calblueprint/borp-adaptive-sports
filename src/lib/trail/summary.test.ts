import { profileFromPreview, summaryFromSession } from './summary';
import { piecewiseGrade, sessionFrom, walk } from './testFixtures';

describe('summaryFromSession', () => {
  it('has the length, the route and an elevation profile', () => {
    const climb = piecewiseGrade([{ grade: 0.05, length: 200 }]);
    const session = sessionFrom(
      walk({ lengthMeters: 200, altitude: d => 100 + climb(d) }),
    );
    const summary = summaryFromSession(session);
    // Distance moves in steps of the fixes' accuracy (5 m here)
    expect(summary.lengthMeters).toBeGreaterThan(190);
    expect(summary.lengthMeters).toBeLessThanOrEqual(200);
    expect(summary.route.length).toBeGreaterThan(100);
    expect(summary.profile).not.toBeNull();
    expect(summary.profile!.maxElevation).toBeGreaterThan(
      summary.profile!.minElevation,
    );
  });

  it('has no profile when no fix had an elevation', () => {
    const session = sessionFrom(
      walk({ lengthMeters: 50, altitude: () => null }),
    );
    expect(summaryFromSession(session).profile).toBeNull();
  });
});

describe('profileFromPreview', () => {
  it('resamples to evenly spaced samples starting at 0', () => {
    const profile = profileFromPreview(
      [
        [10, 100],
        [60, 105],
        [110, 100],
      ],
      true,
      5,
      'barometer',
    )!;
    expect(profile.totalDistanceMeters).toBe(100);
    expect(profile.samples[0]).toEqual({ distance: 0, elevation: 100 });
    expect(profile.samples.at(-1)!.distance).toBeCloseTo(100);
    expect(profile.samples.at(-1)!.elevation).toBeCloseTo(100);
    expect(profile.maxElevation).toBeCloseTo(105, 0);
    expect(profile.minElevation).toBe(100);
    expect(profile.gainMeters).toBe(5);
    expect(profile.source).toBe('barometer');

    const gaps = profile.samples
      .slice(1)
      .map((s, i) => s.distance - profile.samples[i].distance);
    for (const gap of gaps) expect(gap).toBeCloseTo(gaps[0]);
  });

  it('interpolates between preview points', () => {
    const profile = profileFromPreview(
      [
        [0, 0],
        [100, 10],
      ],
      false,
      null,
      'gps',
    )!;
    const middle = profile.samples.find(s => Math.abs(s.distance - 50) < 0.5)!;
    expect(middle.elevation).toBeCloseTo(middle.distance / 10);
    expect(profile.gainMeters).toBe(0);
  });

  it('handles unsorted pairs and rejects too little data', () => {
    expect(
      profileFromPreview(
        [
          [100, 10],
          [0, 0],
        ],
        false,
        null,
        'gps',
      )!.samples[0].elevation,
    ).toBe(0);
    expect(profileFromPreview([[0, 1]], false, null, 'gps')).toBeNull();
    expect(
      profileFromPreview(
        [
          [5, 1],
          [5, 2],
        ],
        false,
        null,
        'gps',
      ),
    ).toBeNull();
  });
});
