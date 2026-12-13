import { describe, expect, it } from 'vitest';
import { fetchAllPages } from './cloudSync';

describe('fetchAllPages', () => {
  it('loads records beyond a single Supabase page', async () => {
    const records = Array.from({ length: 1_050 }, (_, index) => ({ id: String(index) }));
    const ranges: Array<[number, number]> = [];

    const result = await fetchAllPages(async (from, to) => {
      ranges.push([from, to]);
      return records.slice(from, to + 1);
    });

    expect(result).toEqual(records);
    expect(ranges).toEqual([
      [0, 499],
      [500, 999],
      [1_000, 1_499],
    ]);
  });
});
