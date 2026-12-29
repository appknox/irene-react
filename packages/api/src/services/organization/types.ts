/**
 * ============================================================
 * ORGANIZATION
 * ============================================================
 */

/** All of the organization's features. */
export interface ApiOrganizationFeatures {
  app_monitoring: boolean;
  automated_apiscan: boolean;
  dynamicscan_automation: boolean;
  manualscan: boolean;
  partner_dashboard: boolean;
  sso: boolean;
  sbom: boolean;
  store_release_readiness: boolean;
  public_apis: boolean;
  storeknox: boolean;
  privacy: boolean;
  upload_via_url: boolean;
  cyod: boolean;
  member_override_request: boolean;
  offensive_security: boolean;
}

/** Organization-specific AI features. */
export interface ApiOrganizationAiFeatures {
  reporting: boolean;
  pii: boolean;
  knoxiq: boolean;
  ai_dast: boolean;
}

/** All of the organization's properties. */
export interface ApiOrganization {
  id: number;
  name: string;
  logo: string;
  features: ApiOrganizationFeatures;
  ai_features: ApiOrganizationAiFeatures;
  billing_hidden: boolean;
  hide_upsell_features: boolean;
  enable_legacy_cvss_reports: boolean;
  is_trial: boolean;
  mandatory_mfa: boolean;
  cyod_registration_enabled: boolean;
  show_subscription: boolean;
  projects_count: number;
  namespaces_count: number;
  teams_count: number;
}

/**
 * ============================================================
 * MEMBERSHIP
 * ============================================================
 */

/**
 * The signed-in account's standing within one organization. A member is
 * neither an admin nor an owner, so the API states only the two.
 */
export interface ApiOrganizationMe {
  id: number;
  is_admin: boolean;
  is_owner: boolean;
  can_access_partner_dashboard: boolean;
  has_security_permission: boolean;
}

/**
 * One account's membership of an organization: how they joined it, rather than
 * what they may do in it. `member` is the account's own id.
 */
export interface ApiOrganizationMembership {
  member: number;
  role: number;
  role_display: string;
  is_admin: boolean;
  is_active: boolean;
  created_on: string;
  last_logged_in: string | null;
}

/**
 * ============================================================
 * STOREKNOX
 * ============================================================
 */

/** The StoreKnox features an organization is entitled to. */
export interface ApiStoreknoxFeatures {
  inventory: boolean;
  drift_detection: boolean;
  fake_app_detection: boolean;
  use_ai_validation: boolean;
  third_party_scanning: boolean;
}

/** Absent on a deployment without StoreKnox, which is not an error. */
export interface ApiStoreknoxOrganization {
  id: number;
  organization: number;
  created_on: string;
  updated_on: string;
  add_appknox_project_to_inventory_by_default: boolean;
  autodiscovery_onboarding_done: boolean;
  auto_discovery_enabled: boolean;
  sk_features: ApiStoreknoxFeatures;
}

/** One team of an organization, which the project listing filters by. */
export interface ApiOrganizationTeam {
  id: number;
  name: string;
  members_count: number;
  projects_count: number;
  created_on: string;
}

/** What the teams endpoint accepts. `q` filters by team name. */
export interface ApiOrganizationTeamListRequest {
  limit: number;
  offset?: number;
  q?: string;
  /** Leaves out the teams that already have access to this project. */
  exclude_project?: number | string;
}

/** One namespace an organization has claimed, as the API sends it. */
export interface ApiOrganizationNamespace {
  id: number;
  value: string;
  created_on: string;
  approved_on: string | null;
  is_approved: boolean;
  platform: number;
  approved_by: number | null;
  requested_by: number | null;
}

/**
 * An account of an organization: who they are, rather than their standing.
 *
 * The member list carries the account's id and nothing else about them, so a
 * name or an address is read from here, one request per account.
 *
 * @interface ApiOrganizationUser
 * @property {number} id - The account's id, which is what access is granted to.
 * @property {string} username - What they are called.
 * @property {string} email - Their address.
 * @property {boolean} is_active - Whether the account is still active.
 */
export interface ApiOrganizationUser {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
}

/**
 * What the member list accepts. `q` filters by name.
 *
 * @interface ApiOrganizationMemberListRequest
 * @property {number} limit - How many rows to return.
 * @property {number} [offset] - Where the page starts.
 * @property {string} [q] - Text to filter names by.
 */
export interface ApiOrganizationMemberListRequest {
  limit: number;
  offset?: number;
  q?: string;
}
