import { faker } from '@faker-js/faker';

import { ENUMS } from '@irene/enums';

import type {
  ApiPrivacyGeoSettings,
  ApiPrivacyPiiSettings,
  ApiPrivacyProject,
  ApiPrivacyReport,
  ApiPrivacySetting,
} from '@irene/api/services/privacy';

/** The analysis states a scanned app can be in. */
const ANALYSIS_STATUSES: number[] = ENUMS.PM_STATUS.BASE_VALUES;

/** The states a report PDF passes through while it is built. */
const REPORT_STATUSES: number[] = ENUMS.PM_REPORT_STATUS.BASE_VALUES;

export const buildPrivacyProject = (
  overrides: Partial<ApiPrivacyProject> = {}
): ApiPrivacyProject => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  project: faker.number.int({ min: 1, max: 9999 }),
  latest_file: faker.number.int({ min: 1, max: 9999 }),

  latest_file_privacy_analysis_status: faker.helpers.arrayElement(ANALYSIS_STATUSES),

  last_scanned_on: faker.date.recent().toISOString(),
  highlight: faker.datatype.boolean(),
  pii_highlight: faker.datatype.boolean(),
  geo_highlight: faker.datatype.boolean(),
  ...overrides,
});

export const buildPrivacyReport = (
  overrides: Partial<ApiPrivacyReport> = {}
): ApiPrivacyReport => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  file: faker.number.int({ min: 1, max: 9999 }),
  privacy_project: faker.number.int({ min: 1, max: 9999 }),
  language: faker.helpers.arrayElement(['en', 'ja'] as const),
  pdf_progress: faker.number.int({ min: 0, max: 100 }),
  pdf_status: faker.helpers.arrayElement(REPORT_STATUSES),
  report_password: faker.internet.password(),
  generated_on: faker.date.recent().toISOString(),
  refresh_available: faker.datatype.boolean(),

  privacy_analysis_status: faker.helpers.arrayElement(ANALYSIS_STATUSES),
  ...overrides,
});

export const buildPrivacySetting = (
  overrides: Partial<ApiPrivacySetting> = {}
): ApiPrivacySetting => ({
  value: faker.datatype.boolean(),
  settings_parameter: faker.helpers.arrayElement(['pii_email', 'pii_phone', 'pii_person']),
  ...overrides,
});

export const buildPrivacyPiiSettings = (
  overrides: Partial<ApiPrivacyPiiSettings> = {}
): ApiPrivacyPiiSettings => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  mask_pii: faker.datatype.boolean(),
  custom_regex: [faker.string.alphanumeric(8)],
  version: faker.number.int({ min: 1, max: 100 }),
  pii_settings: [buildPrivacySetting()],
  ...overrides,
});

export const buildPrivacyGeoSettings = (
  overrides: Partial<ApiPrivacyGeoSettings> = {}
): ApiPrivacyGeoSettings => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  custom_countries: faker.helpers.arrayElements(['IN', 'US', 'SG', 'AU'], 2),
  version: faker.number.int({ min: 1, max: 100 }),
  geo_settings: [buildPrivacySetting({ settings_parameter: 'geo_cu' })],
  ...overrides,
});
