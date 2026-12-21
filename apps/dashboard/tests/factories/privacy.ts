import { faker } from '@faker-js/faker';

import { ENUMS } from '@irene/enums';
import type { ApiFile } from '@irene/api/services/file';
import type { ApiProject } from '@irene/api/services/project';

import type {
  ApiDangerousPermission,
  ApiGeoLocation,
  ApiPii,
  ApiPrivacyGeoSettings,
  ApiPrivacyPiiSettings,
  ApiPrivacyProject,
  ApiPrivacyReport,
  ApiPrivacySetting,
  ApiPrivacySettingsScanRequest,
  ApiTracker,
} from '@irene/api/services/privacy';

/** The analysis states a scanned app can be in. */
const ANALYSIS_STATUSES: number[] = ENUMS.PM_STATUS.BASE_VALUES;

/** One app in the privacy list, which names its project and file by id. */
export const buildPrivacyProject = (
  overrides: Partial<ApiPrivacyProject> = {}
): ApiPrivacyProject => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  project: faker.number.int({ min: 1, max: 9999 }),
  latest_file: faker.number.int({ min: 1, max: 9999 }),
  latest_file_privacy_analysis_status: faker.helpers.arrayElement(ANALYSIS_STATUSES),
  last_scanned_on: faker.date.recent().toISOString(),
  highlight: false,
  pii_highlight: false,
  geo_highlight: false,
  ...overrides,
});

/** The project a privacy row names, which carries the package and the platform. */
export const buildPrivacyRowProject = (overrides: Partial<ApiProject> = {}): ApiProject => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  uuid: faker.string.uuid(),
  organization: faker.number.int({ min: 1, max: 9999 }),
  name: faker.commerce.productName(),
  package_name: faker.internet.domainName(),
  platform: ENUMS.PLATFORM.ANDROID,
  file_count: faker.number.int({ min: 1, max: 50 }),
  active_profile_id: faker.number.int({ min: 1, max: 999 }),
  is_api_scan_enabled: false,
  is_manual_scan_available: false,
  show_unknown_analysis: false,
  created_on: faker.date.past().toISOString(),
  updated_on: faker.date.recent().toISOString(),
  last_file_created_on: faker.date.recent().toISOString(),
  last_file: null,
  ...overrides,
});

/** The file a privacy row names, which carries the build's name and icon. */
export const buildPrivacyRowFile = (overrides: Partial<ApiFile> = {}): ApiFile => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  uuid: faker.string.uuid(),
  name: faker.commerce.productName(),
  version: faker.system.semver(),
  version_code: String(faker.number.int({ min: 1, max: 999 })),
  icon_url: faker.image.url(),
  project: faker.number.int({ min: 1, max: 9999 }),
  created_on: faker.date.past().toISOString(),
  is_active: true,
  submission: null,
  ...overrides,
});

/** One app's privacy report, and how far the PDF for it has got. */
export const buildPrivacyReport = (
  overrides: Partial<ApiPrivacyReport> = {}
): ApiPrivacyReport => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  file: faker.number.int({ min: 1, max: 9999 }),
  privacy_project: faker.number.int({ min: 1, max: 9999 }),
  language: 'en',
  pdf_progress: 100,
  pdf_status: ENUMS.PM_REPORT_STATUS.COMPLETED,
  report_password: faker.internet.password(),
  generated_on: faker.date.recent().toISOString(),
  refresh_available: false,
  privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
  ...overrides,
});

/** Whether one of the privacy scans has run, and under which id its findings sit. */
export const buildPrivacyScanRequest = (
  overrides: Partial<ApiPrivacySettingsScanRequest> = {}
): ApiPrivacySettingsScanRequest => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  status: ENUMS.PM_PII_STATUS.SUCCESS,
  settings_outdated: false,
  created_at: faker.date.past().toISOString(),
  updated_at: faker.date.recent().toISOString(),
  ...overrides,
});

/** One tracker found in an app. */
export const buildTracker = (overrides: Partial<ApiTracker> = {}): ApiTracker => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  name: faker.company.name(),
  categories: [faker.commerce.department()],

  findings: {
    code_signature: [faker.internet.domainName()],
    network_signature: [faker.internet.domainName()],
  },

  created_at: faker.date.past().toISOString(),
  updated_at: faker.date.recent().toISOString(),
  ...overrides,
});

/** One permission an app asks for that can reach personal data. */
export const buildDangerousPermission = (
  overrides: Partial<ApiDangerousPermission> = {}
): ApiDangerousPermission => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  permission_name: `android.permission.${faker.string.alpha({ length: 8, casing: 'upper' })}`,
  category: faker.commerce.department(),
  created_at: faker.date.past().toISOString(),
  updated_at: faker.date.recent().toISOString(),
  ...overrides,
});

/** One category of personal data an app handles, and every instance of it found. */
export const buildPii = (overrides: Partial<ApiPii> = {}): ApiPii => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  sources: 'BINARY',
  type: faker.commerce.productName(),
  highlight: false,

  pii_data: [
    {
      value: faker.internet.email(),
      source: 'BINARY',
      url: '',
      text_source: faker.system.filePath(),
    },
  ],

  ...overrides,
});

/** One country an app sends data to, and the hosts it reaches there. */
export const buildGeoLocation = (overrides: Partial<ApiGeoLocation> = {}): ApiGeoLocation => ({
  is_high_risk_region: false,
  high_risk_reason: '',
  countryCode: 'IN',
  country_name: 'India',

  hostUrls: [
    {
      ip: faker.internet.ipv4(),
      cidr: '0.0.0.0/0',
      domain: faker.internet.domainName(),
      source: 'BINARY',
      source_location: [faker.system.filePath()],
    },
  ],

  ...overrides,
});

/** What the organization counts as personally identifiable information. */
export const buildPiiSettings = (
  overrides: Partial<ApiPrivacyPiiSettings> = {}
): ApiPrivacyPiiSettings => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  mask_pii: false,
  custom_regex: [],
  version: 1,
  pii_settings: [{ value: true, settings_parameter: 'pii_email_address' }],
  ...overrides,
});

/** Which server locations the organization treats as a concern. */
export const buildGeoSettings = (
  overrides: Partial<ApiPrivacyGeoSettings> = {}
): ApiPrivacyGeoSettings => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  custom_countries: [],
  version: 1,
  geo_settings: [{ value: true, settings_parameter: 'geo_in' }],
  ...overrides,
});

/** One switch in the privacy settings. */
export const buildPrivacySetting = (
  overrides: Partial<ApiPrivacySetting> = {}
): ApiPrivacySetting => ({
  value: faker.datatype.boolean(),
  settings_parameter: 'geo_in',
  ...overrides,
});
