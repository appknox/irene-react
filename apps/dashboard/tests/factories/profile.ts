import { faker } from '@faker-js/faker';

import { ENUMS } from '@irene/enums';

import type {
  ApiInheritedPreference,
  ApiProfile,
  ApiProfileReportPreference,
  ApiVaNotifEmail,
  ApiVulnerabilityPreference,
} from '@irene/api/services/profile';

/** One regulation's answer, and whether it came from the organization. */
export const buildInheritedPreference = (
  overrides: Partial<ApiInheritedPreference> = {}
): ApiInheritedPreference => ({
  value: faker.datatype.boolean(),
  is_inherited: true,
  ...overrides,
});

/** What a profile's reports cover. */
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

/** A project's profile, which carries its analysis settings. */
export const buildProfile = (overrides: Partial<ApiProfile> = {}): ApiProfile => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  show_unknown_analysis: false,
  knoxiq_automated_trigger: false,
  report_preference: buildReportPreference(),
  ...overrides,
});

/** The severity a profile reports one vulnerability at. */
export const buildVulnerabilityPreference = (
  overrides: Partial<ApiVulnerabilityPreference> = {}
): ApiVulnerabilityPreference => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  risk: ENUMS.RISK.HIGH,
  comment: faker.lorem.sentence(),
  updated_by: faker.internet.email(),
  updated_date: faker.date.past().toISOString(),
  ...overrides,
});

/** One address told when a scan of the project finishes. */
export const buildVaNotifEmail = (overrides: Partial<ApiVaNotifEmail> = {}): ApiVaNotifEmail => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  email: faker.internet.email(),
  ...overrides,
});
