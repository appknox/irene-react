import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import { buildOverrideReasonSchema } from '@/features/store-release-readiness/schemas/override-reason';

describe('buildOverrideReasonSchema', () => {
  it('keeps the reason without the spaces around it', () => {
    const reason = faker.lorem.sentence();

    expect(buildOverrideReasonSchema().parse({ comment: `  ${reason}\n` })).toEqual({
      comment: reason,
    });
  });

  it.each([
    ['an empty reason', ''],
    ['a reason of only spaces', '   \n '],
  ])('refuses %s', (_label, comment) => {
    expect(buildOverrideReasonSchema().safeParse({ comment }).success).toBe(false);
  });
});
