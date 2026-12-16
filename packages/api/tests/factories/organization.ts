import { faker } from '@faker-js/faker';

import {
  ORGANIZATION_ARCHIVE_GENERATED_VIA,
  ORGANIZATION_ARCHIVE_TYPE,
  type ApiOidcProvider,
  type ApiOrganization,
  type ApiOrganizationAiFeatures,
  type ApiOrganizationAiFeatureSettings,
  type ApiOrganizationArchive,
  type ApiOrganizationCleanup,
  type ApiOrganizationCleanupPreference,
  type ApiOrganizationEmailDomain,
  type ApiOrganizationFeatures,
  type ApiOrganizationInvitation,
  type ApiOrganizationMe,
  type ApiOrganizationMembership,
  type ApiOrganizationNamespace,
  type ApiOrganizationPreference,
  type ApiOrganizationProject,
  type ApiOrganizationRegisteredDevice,
  type ApiOrganizationSigningCertificate,
  type ApiOrganizationSso,
  type ApiOrganizationTeam,
  type ApiOrganizationTeamMember,
  type ApiOrganizationTeamProject,
  type ApiOrganizationUser,
  type ApiReportPreference,
  type ApiSamlIdpMetadata,
  type ApiSamlSpMetadata,
  type ApiStoreknoxOrganization,
} from '@irene/api/services/organization';

const buildFeatures = (
  overrides: Partial<ApiOrganizationFeatures> = {}
): ApiOrganizationFeatures => ({
  app_monitoring: false,
  dynamicscan_automation: false,
  manualscan: false,
  partner_dashboard: false,
  sso: false,
  sbom: false,
  store_release_readiness: false,
  public_apis: false,
  storeknox: false,
  privacy: false,
  upload_via_url: false,
  cyod: false,
  member_override_request: false,
  offensive_security: false,
  ...overrides,
});

const buildAiFeatures = (
  overrides: Partial<ApiOrganizationAiFeatures> = {}
): ApiOrganizationAiFeatures => ({
  reporting: false,
  pii: false,
  knoxiq: false,
  ai_dast: false,
  ...overrides,
});

export const buildOrganization = (overrides: Partial<ApiOrganization> = {}): ApiOrganization => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  name: faker.company.name(),
  logo: faker.internet.url(),
  features: buildFeatures(),
  ai_features: buildAiFeatures(),
  billing_hidden: false,
  hide_upsell_features: false,
  enable_legacy_cvss_reports: false,
  is_trial: false,
  mandatory_mfa: false,
  cyod_registration_enabled: false,
  show_subscription: true,
  projects_count: faker.number.int({ min: 0, max: 99 }),
  namespaces_count: faker.number.int({ min: 0, max: 9 }),
  teams_count: faker.number.int({ min: 0, max: 9 }),
  ...overrides,
});

export const buildOrganizationMe = (
  overrides: Partial<ApiOrganizationMe> = {}
): ApiOrganizationMe => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  is_admin: false,
  is_owner: false,
  can_access_partner_dashboard: false,
  has_security_permission: false,
  ...overrides,
});

export const buildOrganizationMembership = (
  overrides: Partial<ApiOrganizationMembership> = {}
): ApiOrganizationMembership => ({
  member: faker.number.int({ min: 1, max: 9999 }),
  role: 1,
  role_display: 'Owner',
  is_admin: true,
  is_active: true,
  created_on: faker.date.past().toISOString(),
  last_logged_in: faker.date.recent().toISOString(),
  ...overrides,
});

/** One team within an organization. */
export const buildOrganizationTeam = (
  overrides: Partial<ApiOrganizationTeam> = {}
): ApiOrganizationTeam => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  name: faker.company.name(),
  created_on: faker.date.past().toISOString(),
  members_count: faker.number.int({ min: 0, max: 50 }),
  projects_count: faker.number.int({ min: 0, max: 50 }),
  ...overrides,
});

/** One member of an organization, as the records that refer to them read it. */
export const buildOrganizationUser = (
  overrides: Partial<ApiOrganizationUser> = {}
): ApiOrganizationUser => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  username: faker.internet.username(),
  email: faker.internet.email(),
  is_active: true,
  ...overrides,
});

/** One namespace an organization has claimed, awaiting approval unless told otherwise. */
export const buildOrganizationNamespace = (
  overrides: Partial<ApiOrganizationNamespace> = {}
): ApiOrganizationNamespace => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  value: faker.internet.domainName(),
  created_on: faker.date.past().toISOString(),
  approved_on: null,
  is_approved: false,
  platform: 0,
  approved_by: null,
  requested_by: faker.number.int({ min: 1, max: 9999 }),
  ...overrides,
});

export const buildStoreknoxOrganization = (
  overrides: Partial<ApiStoreknoxOrganization> = {}
): ApiStoreknoxOrganization => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  organization: faker.number.int({ min: 1, max: 9999 }),
  created_on: faker.date.past().toISOString(),
  updated_on: faker.date.recent().toISOString(),
  add_appknox_project_to_inventory_by_default: false,
  autodiscovery_onboarding_done: false,
  auto_discovery_enabled: false,
  sk_features: {
    inventory: false,
    drift_detection: false,
    fake_app_detection: false,
    use_ai_validation: false,
    third_party_scanning: false,
  },
  ...overrides,
});

/** One invitation an organization is still waiting on. */
export const buildOrganizationInvitation = (
  overrides: Partial<ApiOrganizationInvitation> = {}
): ApiOrganizationInvitation => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  email: faker.internet.email(),
  created_on: faker.date.recent().toISOString(),
  updated_on: faker.date.recent().toISOString(),
  team: null,
  ...overrides,
});

/** One person's place in a team, which carries their id alone. */
export const buildOrganizationTeamMember = (
  overrides: Partial<ApiOrganizationTeamMember> = {}
): ApiOrganizationTeamMember => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  ...overrides,
});

/** One project's place in a team, read-only unless told otherwise. */
export const buildOrganizationTeamProject = (
  overrides: Partial<ApiOrganizationTeamProject> = {}
): ApiOrganizationTeamProject => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  write: false,
  ...overrides,
});

/** One of an organization's projects, as its own list sends it. */
export const buildOrganizationProject = (
  overrides: Partial<ApiOrganizationProject> = {}
): ApiOrganizationProject => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  name: faker.commerce.productName(),
  package_name: faker.internet.domainName(),
  platform: 0,
  ...overrides,
});

/** Whether an organization's AI features are switched on. */
export const buildOrganizationAiFeatureSettings = (
  overrides: Partial<ApiOrganizationAiFeatureSettings> = {}
): ApiOrganizationAiFeatureSettings => ({
  reporting: faker.datatype.boolean(),
  pii: faker.datatype.boolean(),
  ...overrides,
});

/** Which regulations the reports carry, every one of them. */
export const buildReportPreference = (
  overrides: Partial<ApiReportPreference> = {}
): ApiReportPreference => ({
  show_pcidss: faker.datatype.boolean(),
  show_hipaa: faker.datatype.boolean(),
  show_gdpr: faker.datatype.boolean(),
  show_nist: faker.datatype.boolean(),
  show_sama: faker.datatype.boolean(),
  show_dora: faker.datatype.boolean(),
  show_eucra: faker.datatype.boolean(),
  show_popia: faker.datatype.boolean(),
  ...overrides,
});

/** Which regulations an organization's reports carry. */
export const buildOrganizationPreference = (
  overrides: Partial<ApiOrganizationPreference> = {}
): ApiOrganizationPreference => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  report_preference: buildReportPreference(),
  ...overrides,
});

/** One device a member has registered with the organization. */
export const buildOrganizationRegisteredDevice = (
  overrides: Partial<ApiOrganizationRegisteredDevice> = {}
): ApiOrganizationRegisteredDevice => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  name: faker.commerce.productName(),
  serial_number: faker.string.alphanumeric(12).toUpperCase(),
  model: faker.commerce.productName(),
  platform: faker.number.int({ min: 0, max: 1 }),
  is_connected: faker.datatype.boolean(),
  created_on: faker.date.past().toISOString(),
  ...overrides,
});

/** Whether single sign-on is on, and whether it is the only way in. */
export const buildOrganizationSso = (
  overrides: Partial<ApiOrganizationSso> = {}
): ApiOrganizationSso => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  enabled: faker.datatype.boolean(),
  enforced: faker.datatype.boolean(),
  ...overrides,
});

/** What Appknox was told about an identity provider. */
export const buildSamlIdpMetadata = (
  overrides: Partial<ApiSamlIdpMetadata> = {}
): ApiSamlIdpMetadata => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  entity_id: faker.internet.url(),
  sso_service_url: faker.internet.url(),
  created_on: faker.date.past().toISOString(),
  certificate: {
    issuer: faker.company.name(),
    issued_on: faker.date.past().toISOString(),
    expires_on: faker.date.future().toISOString(),
    fingerprint_sha256: faker.string.hexadecimal({ length: 64, prefix: '' }),
    fingerprint_sha1: faker.string.hexadecimal({ length: 40, prefix: '' }),
  },
  ...overrides,
});

/** What an identity provider needs to know about Appknox. */
export const buildSamlSpMetadata = (
  overrides: Partial<ApiSamlSpMetadata> = {}
): ApiSamlSpMetadata => ({
  entity_id: faker.internet.url(),
  acs_url: faker.internet.url(),
  named_id_format: faker.internet.url(),
  metadata: `<EntityDescriptor entityID="${faker.internet.url()}" />`,
  ...overrides,
});

/** The OpenID Connect provider an organization signs in through. */
export const buildOidcProvider = (overrides: Partial<ApiOidcProvider> = {}): ApiOidcProvider => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  username: faker.internet.username(),
  scopes_supported: ['openid', 'email'],
  enabled: faker.datatype.boolean(),
  client_id: faker.string.uuid(),
  client_secret: faker.string.alphanumeric(32),
  discovery_url: faker.internet.url(),
  ...overrides,
});

/** One iOS signing certificate an organization holds. */
export const buildOrganizationSigningCertificate = (
  overrides: Partial<ApiOrganizationSigningCertificate> = {}
): ApiOrganizationSigningCertificate => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  name: faker.commerce.productName(),
  bundle_id: faker.internet.domainName(),
  app_id: faker.string.alphanumeric(10),
  team_id: faker.string.alphanumeric(10).toUpperCase(),
  is_active: false,
  is_expired: false,
  provisions_all_devices: false,
  provisioned_udids: [],
  expires_at: faker.date.future().toISOString(),
  ...overrides,
});

/** One archive export an organization asked for. */
export const buildOrganizationArchive = (
  overrides: Partial<ApiOrganizationArchive> = {}
): ApiOrganizationArchive => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  created_on: faker.date.past().toISOString(),
  available_until: faker.date.future().toISOString(),
  generated_by: faker.number.int({ min: 1, max: 9999 }),
  from_date: null,
  to_date: null,
  progress_percent: 100,
  generated_via: ORGANIZATION_ARCHIVE_GENERATED_VIA.dashboard,
  archive_type: ORGANIZATION_ARCHIVE_TYPE.comprehensive,
  ...overrides,
});

/** Whether old binaries are cleaned up, and how many are kept. */
export const buildOrganizationCleanupPreference = (
  overrides: Partial<ApiOrganizationCleanupPreference> = {}
): ApiOrganizationCleanupPreference => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  is_enabled: faker.datatype.boolean(),
  files_to_keep: faker.number.int({ min: 2, max: 50 }),
  last_cleaned_at: faker.date.past().toISOString(),
  ...overrides,
});

/** One cleanup that has run. */
export const buildOrganizationCleanup = (
  overrides: Partial<ApiOrganizationCleanup> = {}
): ApiOrganizationCleanup => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  user: faker.number.int({ min: 1, max: 9999 }),
  created_on: faker.date.past().toISOString(),
  projects: [
    {
      package_name: faker.internet.domainName(),
      cleaned_files_count: faker.number.int({ min: 1, max: 100 }),
    },
  ],
  type: 'Manual',
  ...overrides,
});

/** One email domain an organization restricts its accounts to. */
export const buildOrganizationEmailDomain = (
  overrides: Partial<ApiOrganizationEmailDomain> = {}
): ApiOrganizationEmailDomain => ({
  id: faker.number.int({ min: 1, max: 9999 }),
  domain_name: faker.internet.domainName(),
  ...overrides,
});
