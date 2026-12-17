import { faker } from '@faker-js/faker';

import { ENUMS } from '@irene/enums';

import type {
  ApiStoreReleaseReadinessFinding,
  ApiStoreReleaseReadinessReport,
  ApiStoreReleaseReadinessScan,
  ApiStoreReleaseReadinessScanFinding,
} from '@irene/api/services/store-release-readiness';

export const buildStoreReleaseReadinessScanFinding = (
  overrides: Partial<ApiStoreReleaseReadinessScanFinding> = {}
): ApiStoreReleaseReadinessScanFinding => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  check_id: faker.string.alphanumeric(8),
  title: faker.lorem.words(4),
  category: faker.lorem.word(),
  severity: faker.helpers.arrayElement(ENUMS.STORE_RELEASE_FINDING_SEVERITY.BASE_VALUES),
  passed: faker.datatype.boolean(),
  evidence: faker.lorem.sentence(),
  remediation_steps: [faker.lorem.sentence(), faker.lorem.sentence()],
  guideline_reference: faker.internet.url(),
  platform: faker.helpers.arrayElement(ENUMS.PLATFORM.BASE_VALUES),
  explanation: faker.lorem.sentence(),
  source: faker.lorem.word(),
  field_checked: faker.lorem.word(),
  expected: faker.lorem.word(),
  signal_enriched: faker.datatype.boolean(),
  enrichment_details: {},
  is_overridden: false,
  overridden_by: null,
  overridden_at: null,
  override_comment: '',
  created_at: faker.date.past().toISOString(),
  ...overrides,
});

export const buildStoreReleaseReadinessScan = (
  overrides: Partial<ApiStoreReleaseReadinessScan> = {}
): ApiStoreReleaseReadinessScan => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  file: faker.number.int({ min: 1, max: 9999 }),
  file_name: faker.system.fileName(),
  project_id: faker.number.int({ min: 1, max: 9999 }),
  package_name: faker.internet.domainName(),
  platform: faker.helpers.arrayElement(ENUMS.PLATFORM.BASE_VALUES),
  status: faker.helpers.arrayElement(ENUMS.STORE_RELEASE_SCAN_STATUS.BASE_VALUES),
  verdict: faker.helpers.arrayElement(ENUMS.STORE_RELEASE_VERDICT.BASE_VALUES),
  verdict_display: faker.lorem.words(3),
  total_checks: faker.number.int({ min: 10, max: 60 }),
  passed_count: faker.number.int({ min: 0, max: 40 }),
  failed_count: faker.number.int({ min: 0, max: 10 }),
  blocker_count: faker.number.int({ min: 0, max: 5 }),
  warning_count: faker.number.int({ min: 0, max: 5 }),
  untested_count: faker.number.int({ min: 0, max: 5 }),
  overridden_count: faker.number.int({ min: 0, max: 5 }),
  created_at: faker.date.past().toISOString(),
  completed_at: faker.date.recent().toISOString(),
  icon_url: faker.image.url(),
  error_message: null,
  updated_at: faker.date.recent().toISOString(),
  ...overrides,
});

export const buildStoreReleaseReadinessFinding = (
  overrides: Partial<ApiStoreReleaseReadinessFinding> = {}
): ApiStoreReleaseReadinessFinding => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  check_id: faker.string.alphanumeric(8),
  title: faker.lorem.words(4),
  category: faker.lorem.word(),
  severity: faker.helpers.arrayElement(ENUMS.STORE_RELEASE_FINDING_SEVERITY.BASE_VALUES),
  passed: faker.datatype.boolean(),
  is_overridden: false,
  override_comment: null,
  evidence: faker.lorem.sentence(),
  remediation_steps: [faker.lorem.sentence(), faker.lorem.sentence()],
  guideline_reference: faker.internet.url(),
  explanation: faker.lorem.sentence(),
  source: faker.lorem.word(),
  field_checked: faker.lorem.word(),
  expected: faker.lorem.word(),
  ...overrides,
});

export const buildStoreReleaseReadinessReport = (
  overrides: Partial<ApiStoreReleaseReadinessReport> = {}
): ApiStoreReleaseReadinessReport => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  language: faker.helpers.arrayElement(['en', 'ja'] as const),
  pdf_progress: faker.number.int({ min: 0, max: 100 }),
  pdf_status: faker.helpers.arrayElement(ENUMS.STORE_RELEASE_REPORT_STATUS.BASE_VALUES),
  report_password: faker.internet.password(),
  generated_on: faker.date.recent().toISOString(),
  refresh_available: faker.datatype.boolean(),
  ...overrides,
});
