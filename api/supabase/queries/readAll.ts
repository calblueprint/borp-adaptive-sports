type Page<T> = {
  data: T[] | null;
  error: { message: string } | null;
};

const PAGE_SIZE = 200;

// Reads every row of a query, a page at a time. Stops at the first short
// page, so a list that fits in one page takes one request.
export async function readAll<T>(
  page: (from: number, to: number) => PromiseLike<Page<T>>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(
      rows.length,
      rows.length + PAGE_SIZE - 1,
    );
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}
