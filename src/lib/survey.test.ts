import { questionList, validateAll, validateAnswer } from './survey';

const question = (column: string) =>
  questionList.find(q => q.column === column)!;

// The id of the option with this label, e.g. optionId('site_type_ids', 'Beach')
const optionId = (column: string, label: string) =>
  question(column).options!.find(o => o.label === label)!.id;

// An id that is not in any option list
const MISSING_ID = 9999;

describe('validateAnswer for text questions (terrain_notes)', () => {
  const q = question('terrain_notes');

  it('accepts a short description', () => {
    expect(validateAnswer(q, 'Packed gravel')).toBeNull();
  });

  it('rejects a description of 1001 characters', () => {
    expect(validateAnswer(q, 'a'.repeat(1001))).toBe(
      'Keep it under 1000 characters',
    );
  });
});

describe('validateAnswer for single questions (van_park)', () => {
  const q = question('van_park');

  it('accepts the id of the option "Yes"', () => {
    expect(validateAnswer(q, optionId('van_park', 'Yes'))).toBeNull();
  });

  it('rejects an id that is not one of the options', () => {
    expect(validateAnswer(q, MISSING_ID)).toBe('Choose one of the options');
  });
});

describe('validateAnswer for multi questions (site_type_ids)', () => {
  const q = question('site_type_ids');
  const beach = optionId('site_type_ids', 'Beach');
  const park = optionId('site_type_ids', 'Park');

  it('accepts Beach and Park together', () => {
    expect(validateAnswer(q, [beach, park])).toBeNull();
  });

  it('rejects an id that is not one of the options', () => {
    expect(validateAnswer(q, [MISSING_ID])).toBe(
      'Choose from the listed options',
    );
  });

  it('rejects the same option chosen twice', () => {
    expect(validateAnswer(q, [beach, beach])).toBe(
      'Choose from the listed options',
    );
  });
});

describe('validateAnswer with blank answers', () => {
  const q = question('terrain_notes');

  it('returns null for an empty string, undefined, and an empty array', () => {
    expect(validateAnswer(q, '')).toBeNull();
    expect(validateAnswer(q, undefined)).toBeNull();
    expect(validateAnswer(q, [])).toBeNull();
  });
});

describe('validateAll', () => {
  it('gives no errors for empty answers', () => {
    expect(validateAll({})).toEqual({});
  });

  it('puts an error under the column name of a bad answer', () => {
    const errors = validateAll({ terrain_notes: 'a'.repeat(1001) });
    expect(errors.terrain_notes).toBe('Keep it under 1000 characters');
  });

  it('gives no error for a valid answer', () => {
    const errors = validateAll({
      terrain_notes: 'a'.repeat(1001),
      zip: '94704',
    });
    expect(errors.zip).toBeUndefined();
  });
});
