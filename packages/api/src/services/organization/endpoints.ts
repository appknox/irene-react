import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for the organization an account belongs to, and what it is entitled to. */
export const OrganizationEndpoints = {
  list: () => `${API_NAMESPACES.v1}/organizations` as const,

  /** The signed-in account's standing within one organization: role, permissions, last seen. */
  me: (organizationId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/me` as const,

  /**
   * Which AI features the organization has switched on.
   *
   * Separate from the entitlements on the organization itself: those say what
   * was bought, this says what the organization chose to turn on.
   */
  aiFeatures: (organizationId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/ai_features` as const,

  /** One member's standing: their role, when they joined, and when they were last seen. */
  member: (organizationId: number | string, userId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/members/${encodeURIComponent(userId)}` as const,

  /** One user of an organization, by their account: who they are rather than their standing. */
  user: (organizationId: number | string, userId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/users/${encodeURIComponent(userId)}` as const,

  /** The teams of an organization, which the project listing filters by. */
  teams: (organizationId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/teams` as const,

  /** One namespace an organization has claimed, which a moderator approves or rejects. */
  namespace: (organizationId: number | string, namespaceId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/namespaces/${encodeURIComponent(namespaceId)}` as const,

  /** The StoreKnox organization, which not every deployment has. */
  storeknoxOrganization: () => `${API_NAMESPACES.v2}/sk_organization` as const,
};
