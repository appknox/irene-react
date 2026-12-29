import { faker } from '@faker-js/faker';

import { ENUMS } from '@irene/enums';
import type { ApiFileExploitability, ApiFileRisk } from '@irene/api/services/file';
import type { ApiOrganizationTeam } from '@irene/api/services/organization';

import type {
  ApiProxySettings,
  ApiScanAutomationPreference,
  ApiScanOptions,
} from '@irene/api/services/profile';

import type {
  ApiProject,
  ApiProjectCollaborator,
  ApiProjectFileTag,
  ApiProjectLastFile,
  ApiProjectTeam,
} from '@irene/api/services/project';

/** One tag on an uploaded file. */
export const buildProjectFileTag = (
  overrides: Partial<ApiProjectFileTag> = {}
): ApiProjectFileTag => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  name: faker.word.noun(),
  ...overrides,
});

/**
 * The most recent upload of a project, scanned and active.
 *
 * Every flag is settled rather than random, so a test that cares about one
 * sets it and a test that does not reads a file nothing is pending on.
 */
export const buildProjectLastFile = (
  overrides: Partial<ApiProjectLastFile> = {}
): ApiProjectLastFile => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  name: faker.commerce.productName(),
  version: faker.system.semver(),
  version_code: String(faker.number.int({ min: 1, max: 999 })),
  icon_url: faker.image.url(),
  created_on: faker.date.recent().toISOString(),
  is_static_done: true,
  is_dynamic_done: true,
  is_api_done: true,
  is_manual_done: false,
  is_active: true,
  manual: ENUMS.MANUAL.NONE,
  knoxiq_status: ENUMS.KNOXIQ_SCAN_STATUS.LEGACY,
  is_knoxiq_automated: false,
  tags: [buildProjectFileTag()],
  ...overrides,
});

/** A project with one upload against it. */
export const buildProject = (overrides: Partial<ApiProject> = {}): ApiProject => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  uuid: faker.string.uuid(),
  organization: faker.number.int({ min: 1, max: 9999 }),
  name: faker.commerce.productName(),
  package_name: faker.internet.domainName(),
  platform: ENUMS.PLATFORM.ANDROID,
  file_count: faker.number.int({ min: 1, max: 50 }),
  active_profile_id: faker.number.int({ min: 1, max: 999 }),
  is_api_scan_enabled: true,
  is_manual_scan_available: false,
  show_unknown_analysis: false,
  created_on: faker.date.past().toISOString(),
  updated_on: faker.date.recent().toISOString(),
  last_file_created_on: faker.date.recent().toISOString(),
  last_file: buildProjectLastFile(),
  ...overrides,
});

/** A project nothing has been uploaded to, which the listing still lists. */
export const buildProjectWithoutFile = (overrides: Partial<ApiProject> = {}): ApiProject =>
  buildProject({ last_file: null, file_count: 0, ...overrides });

/** A page of projects, as the list endpoint envelopes it. */
export const buildProjectListResponse = (
  results: ApiProject[] = [buildProject()],
  overrides: Partial<{ count: number; next: string | null; previous: string | null }> = {}
) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
  ...overrides,
});

/** The finding counts of one file, all zero unless a test asks otherwise. */
export const buildFileRisk = (overrides: Partial<ApiFileRisk> = {}): ApiFileRisk => ({
  file: faker.number.int({ min: 1, max: 9999 }),
  rating: 0,
  risk_count_critical: 0,
  risk_count_high: 0,
  risk_count_medium: 0,
  risk_count_low: 0,
  risk_count_passed: 0,
  risk_count_unknown: 0,
  overridden_passed_risk_count: 0,
  ...overrides,
});

/** How exploitable one file's findings are, as KnoxIQ grades them. Nothing graded unless asked. */
export const buildFileExploitability = (
  overrides: Partial<ApiFileExploitability> = {}
): ApiFileExploitability => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  exploitability_count_high: 0,
  exploitability_count_medium: 0,
  exploitability_count_low: 0,
  exploitability_count_passed: 0,
  exploitability_count_unknown: 0,
  ...overrides,
});

/** One team the project filter offers. */
export const buildOrganizationTeam = (
  overrides: Partial<ApiOrganizationTeam> = {}
): ApiOrganizationTeam => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  name: faker.company.name(),
  members_count: faker.number.int({ min: 1, max: 20 }),
  projects_count: faker.number.int({ min: 0, max: 20 }),
  created_on: faker.date.past().toISOString(),
  ...overrides,
});

/** One team with access to a project, as the settings screen lists it. */
export const buildProjectTeam = (overrides: Partial<ApiProjectTeam> = {}): ApiProjectTeam => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  name: faker.company.name(),
  write: false,
  members_count: faker.number.int({ min: 1, max: 99 }),
  ...overrides,
});

/** One person with access to a project directly. */
export const buildProjectCollaborator = (
  overrides: Partial<ApiProjectCollaborator> = {}
): ApiProjectCollaborator => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  username: faker.internet.username(),
  email: faker.internet.email(),
  write: false,
  is_active: true,
  ...overrides,
});

/** The proxy a project's dynamic scans are routed through. */
export const buildProxySettings = (
  overrides: Partial<ApiProxySettings> = {}
): ApiProxySettings => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  host: '',
  port: '',
  enabled: false,
  ...overrides,
});

/** The hosts a project's API capture is limited to. */
export const buildApiScanOptions = (overrides: Partial<ApiScanOptions> = {}): ApiScanOptions => ({
  ds_api_capture_filters: [],
  ...overrides,
});

/** Whether an API scan follows a dynamic scan on its own. */
export const buildApiScanAutomation = (
  overrides: Partial<ApiScanAutomationPreference> = {}
): ApiScanAutomationPreference => ({
  api_scan_automation_enabled: false,
  ...overrides,
});
