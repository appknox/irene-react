/**
 * The cache keys of the RASP console, rooted at the organization whose console
 * it is: every RASP answer is one tenant's, so two organizations never share a
 * cached row, and invalidating `all(organizationId)` refreshes every RASP page.
 *
 * Only the keys more than one section reads live here. A section adds its own
 * beneath `all()` in its own query module (`queries/apps.ts` for Apps), so
 * sections built side by side do not edit one file.
 */
export const raspKeys = {
  all: (organizationId: string) => ['rasp', organizationId] as const,
  me: (organizationId: string) => [...raspKeys.all(organizationId), 'me'] as const,
  apps: (organizationId: string) => [...raspKeys.all(organizationId), 'apps'] as const,
  profiles: (organizationId: string) => [...raspKeys.all(organizationId), 'profiles'] as const,
};
