import { faker } from '@faker-js/faker';

import type { ApiSbomComponentExport } from '@irene/api/services/sbom';

export const buildApiSbomComponentExport = (
  overrides: Partial<ApiSbomComponentExport> = {}
): ApiSbomComponentExport => ({
  id: faker.number.int({ min: 1, max: 99999 }),
  status: faker.number.int({ min: 1, max: 4 }),
  download_url: faker.internet.url(),
  ...overrides,
});
