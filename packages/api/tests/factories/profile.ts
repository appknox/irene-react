import { faker } from '@faker-js/faker';

import type {
  ApiInheritedPreference,
  ApiProfile,
  ApiProfileReportPreference,
  ApiProxySettings,
  ApiScanAutomationPreference,
  ApiScanOptions,
  ApiVaNotifEmail,
  ApiVulnerabilityPreference,
} from '@irene/api/services/profile';

export const buildProxySettings = (
  overrides: Partial<ApiProxySettings> = {}
): ApiProxySettings => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  host: faker.internet.domainName(),
  port: String(faker.internet.port()),
  enabled: faker.datatype.boolean(),
  ...overrides,
});

export const buildApiScanOptions = (overrides: Partial<ApiScanOptions> = {}): ApiScanOptions => ({
  ds_api_capture_filters: [faker.internet.domainName()],
  ...overrides,
});

export const buildApiScanAutomation = (
  overrides: Partial<ApiScanAutomationPreference> = {}
): ApiScanAutomationPreference => ({
  api_scan_automation_enabled: faker.datatype.boolean(),
  ...overrides,
});

export const buildInheritedPreference = (
  overrides: Partial<ApiInheritedPreference> = {}
): ApiInheritedPreference => ({
  value: faker.datatype.boolean(),
  is_inherited: true,
  ...overrides,
});

export const buildReportPreference = (
  overrides: Partial<ApiProfileReportPreference> = {}
): ApiProfileReportPreference => ({
  show_static_scan: true,
  show_dynamic_scan: true,
  show_api_scan: false,
  show_manual_scan: false,
  show_needs_review_analyses: false,
  show_pcidss: buildInheritedPreference(),
  show_hipaa: buildInheritedPreference(),
  show_gdpr: buildInheritedPreference(),
  show_nist: buildInheritedPreference(),
  show_sama: buildInheritedPreference(),
  show_dora: buildInheritedPreference(),
  show_eucra: buildInheritedPreference(),
  show_popia: buildInheritedPreference(),
  ...overrides,
});

export const buildProfile = (overrides: Partial<ApiProfile> = {}): ApiProfile => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  show_unknown_analysis: faker.datatype.boolean(),
  knoxiq_automated_trigger: faker.datatype.boolean(),
  report_preference: buildReportPreference(),
  ...overrides,
});

export const buildVulnerabilityPreference = (
  overrides: Partial<ApiVulnerabilityPreference> = {}
): ApiVulnerabilityPreference => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  risk: faker.number.int({ min: 0, max: 4 }),
  comment: faker.lorem.sentence(),
  updated_by: faker.internet.email(),
  updated_date: faker.date.past().toISOString(),
  ...overrides,
});

export const buildVaNotifEmail = (overrides: Partial<ApiVaNotifEmail> = {}): ApiVaNotifEmail => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  email: faker.internet.email(),
  ...overrides,
});
