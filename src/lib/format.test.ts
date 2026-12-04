import {
  formatCoordinates,
  formatMiles,
  formatShortDate,
  formatValue,
  matchesSearch,
  plural,
  shortName,
  statusLabel,
} from './format';

describe('formatValue', () => {
  it('shows missing answers as not answered', () => {
    expect(formatValue(null)).toBe('Not answered');
    expect(formatValue(undefined)).toBe('Not answered');
    expect(formatValue('')).toBe('Not answered');
  });

  it('shows yes/no answers as words', () => {
    expect(formatValue(true)).toBe('Yes');
    expect(formatValue(false)).toBe('No');
  });

  it('joins lists, and says when a list is empty', () => {
    expect(formatValue(['Hiking', 'Fishing'])).toBe('Hiking, Fishing');
    expect(formatValue([])).toBe('None');
  });

  it('shows numbers as text', () => {
    expect(formatValue(1.5)).toBe('1.5');
  });
});

describe('formatShortDate', () => {
  it('leaves the year off for dates this year', () => {
    const thisYear = new Date().getFullYear();
    const date = new Date(thisYear, 9, 27).toISOString();
    expect(formatShortDate(date)).toBe('Oct 27');
  });

  it('adds the year for dates in other years', () => {
    const date = new Date(2020, 2, 8).toISOString();
    expect(formatShortDate(date)).toBe('Mar 8, 2020');
  });

  it('returns nothing for a missing date', () => {
    expect(formatShortDate(null)).toBe('');
  });
});

describe('shortName', () => {
  it('keeps the first name and the last initial', () => {
    expect(shortName('Priya Nair')).toBe('Priya N.');
    expect(shortName('Maya Li Chen')).toBe('Maya C.');
  });

  it('keeps a single name as it is', () => {
    expect(shortName('Bonnie')).toBe('Bonnie');
  });

  it('falls back when there is no name', () => {
    expect(shortName(null)).toBe('Unknown volunteer');
    expect(shortName('  ')).toBe('Unknown volunteer');
  });
});

describe('statusLabel', () => {
  it('turns a status into readable words', () => {
    expect(statusLabel('submitted')).toBe('Submitted');
    expect(statusLabel('sent_back')).toBe('Sent back');
  });
});

describe('number formatting', () => {
  it('converts meters to miles with one decimal', () => {
    expect(formatMiles(5632.7)).toBe('3.5 mi');
  });

  it('rounds coordinates to four decimals', () => {
    expect(formatCoordinates(37.898765, -122.267891)).toBe(
      '37.8988, -122.2679',
    );
  });

  it('only adds an s when there is more than one', () => {
    expect(plural(1, 'pin')).toBe('1 pin');
    expect(plural(0, 'pin')).toBe('0 pins');
    expect(plural(8, 'pin')).toBe('8 pins');
  });
});

describe('matchesSearch', () => {
  it('matches part of a name, ignoring capitals and extra spaces', () => {
    expect(matchesSearch('Jewel Lake Boardwalk', '  lake ')).toBe(true);
    expect(matchesSearch('Jewel Lake Boardwalk', 'merritt')).toBe(false);
  });
});
