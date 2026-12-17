import { faker } from '@faker-js/faker';
import type { ApiFile } from '@irene/api/services/file';

export const buildFile = (overrides: Partial<ApiFile> = {}): ApiFile => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  version: faker.system.semver(),
  version_code: String(faker.number.int({ min: 1, max: 9999 })),
  ...overrides,
});
