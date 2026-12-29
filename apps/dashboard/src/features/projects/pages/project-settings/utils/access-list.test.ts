import { describe, expect, it } from 'vitest';
import { rewriteAccessRow } from '@/features/projects/pages/project-settings/utils/access-list';

describe('rewriting one row of a cached page', () => {
  it('rewrites only the row the id names', () => {
    const page: { items: { id: number; write: boolean }[] } = {
      items: [
        { id: 1, write: false },
        { id: 2, write: false },
      ],
    };

    expect(rewriteAccessRow(page, 2, { write: true })).toEqual({
      items: [
        { id: 1, write: false },
        { id: 2, write: true },
      ],
    });
  });

  it('writes nothing where nothing is cached', () => {
    expect(
      rewriteAccessRow<{ items: { id: number; write: boolean }[] }>(undefined, 1, { write: true })
    ).toBeUndefined();
  });
});
