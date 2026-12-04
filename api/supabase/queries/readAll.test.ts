import { readAll } from './readAll';

// A fake table with `total` rows, served a page at a time like Supabase does.
// Records each range asked for.
function fakeTable(total: number) {
  const requests: [number, number][] = [];
  const page = (from: number, to: number) => {
    requests.push([from, to]);
    const data = Array.from(
      { length: Math.max(0, Math.min(to, total - 1) - from + 1) },
      (_, i) => from + i,
    );
    return Promise.resolve({ data, error: null });
  };
  return { page, requests };
}

describe('readAll', () => {
  it('takes one request when everything fits in one page', async () => {
    const table = fakeTable(5);
    expect(await readAll(table.page)).toEqual([0, 1, 2, 3, 4]);
    expect(table.requests).toEqual([[0, 199]]);
  });

  it('keeps reading pages until it gets a short one', async () => {
    const table = fakeTable(450);
    const rows = await readAll(table.page);
    expect(rows).toHaveLength(450);
    expect(rows.at(-1)).toBe(449);
    expect(table.requests).toEqual([
      [0, 199],
      [200, 399],
      [400, 599],
    ]);
  });

  it('asks once more when the last page is exactly full', async () => {
    const table = fakeTable(200);
    expect(await readAll(table.page)).toHaveLength(200);
    expect(table.requests).toEqual([
      [0, 199],
      [200, 399],
    ]);
  });

  it('returns nothing for an empty table', async () => {
    expect(await readAll(fakeTable(0).page)).toEqual([]);
  });

  it('throws the database error', async () => {
    const failing = () =>
      Promise.resolve({ data: null, error: { message: 'permission denied' } });
    await expect(readAll(failing)).rejects.toThrow('permission denied');
  });
});
