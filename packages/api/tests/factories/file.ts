import { faker } from '@faker-js/faker';
import type { ApiFile } from '@irene/api/services/file';

export const buildFile = (overrides: Partial<ApiFile> = {}): ApiFile => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  uuid: faker.string.uuid(),
  name: faker.commerce.productName(),
  version: faker.system.semver(),
  version_code: String(faker.number.int({ min: 1, max: 999 })),
  icon_url: faker.image.url(),
  project: faker.number.int({ min: 1, max: 9999 }),
  created_on: faker.date.past().toISOString(),
  is_active: faker.datatype.boolean(),
  submission: null,
  ...overrides,
});
