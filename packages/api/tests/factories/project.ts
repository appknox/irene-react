import { faker } from '@faker-js/faker';

import type {
  ApiProject,
  ApiProjectFileTag,
  ApiProjectLastFile,
} from '@irene/api/services/project';

export const buildProjectFileTag = (
  overrides: Partial<ApiProjectFileTag> = {}
): ApiProjectFileTag => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  name: faker.word.noun(),
  ...overrides,
});

export const buildProjectLastFile = (
  overrides: Partial<ApiProjectLastFile> = {}
): ApiProjectLastFile => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  name: faker.commerce.productName(),
  version: faker.system.semver(),
  version_code: String(faker.number.int({ min: 1, max: 999 })),
  icon_url: faker.image.url(),
  created_on: faker.date.recent().toISOString(),
  is_static_done: faker.datatype.boolean(),
  is_dynamic_done: faker.datatype.boolean(),
  is_api_done: faker.datatype.boolean(),
  is_manual_done: faker.datatype.boolean(),
  is_active: faker.datatype.boolean(),
  manual: faker.number.int({ min: 0, max: 2 }),
  knoxiq_status: faker.number.int({ min: 0, max: 3 }),
  is_knoxiq_automated: faker.datatype.boolean(),
  tags: [buildProjectFileTag()],
  ...overrides,
});

export const buildProject = (overrides: Partial<ApiProject> = {}): ApiProject => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  uuid: faker.string.uuid(),
  organization: faker.number.int({ min: 1, max: 9999 }),
  name: faker.commerce.productName(),
  package_name: faker.internet.domainName(),
  platform: faker.helpers.arrayElement([0, 1, 2] as const),
  file_count: faker.number.int({ min: 0, max: 50 }),
  active_profile_id: faker.number.int({ min: 1, max: 999 }),
  is_api_scan_enabled: faker.datatype.boolean(),
  is_manual_scan_available: faker.datatype.boolean(),
  show_unknown_analysis: faker.datatype.boolean(),
  created_on: faker.date.past().toISOString(),
  updated_on: faker.date.recent().toISOString(),
  last_file_created_on: faker.date.recent().toISOString(),
  last_file: buildProjectLastFile(),
  ...overrides,
});
