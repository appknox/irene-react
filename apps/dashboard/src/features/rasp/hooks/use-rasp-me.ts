import { useQuery } from '@tanstack/react-query';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspMeOptions } from '@/features/rasp/queries/common';

/**
 * The scopes rasp-api grants a console session. A page names the one an action
 * needs, rather than a role, as the console it replaces did.
 */
export type RaspScope =
  | 'apps:read'
  | 'audit:read'
  | 'config:read'
  | 'enrollments:write'
  | 'eval:read'
  | 'events:read'
  | 'installs:read'
  | 'installs:write'
  | 'integration:write'
  | 'licence:issue'
  | 'licence:read'
  | 'licence:revoke'
  | 'policy:read'
  | 'policy:write'
  | 'quarantine:read'
  | 'tenants:commission';

/**
 * The signed-in member as rasp-api sees them: tenant, subject, role and the
 * scopes of the session, read from the console's `me`.
 *
 * @returns The query; `data` is undefined until it answers.
 */
export const useRaspMe = () => useQuery(raspMeOptions(useRaspOrganizationId()));

/**
 * Whether the signed-in member holds a scope, read from `useRaspMe`.
 *
 * A render hint, never the control: rasp-api answers the same question on every
 * call, so hiding a button only spares the member a refusal. It is false until
 * `me` answers, so an action appears once it is known to be allowed. To tell
 * "not yet known" from "not held", read `useRaspMe().data` beside it.
 *
 * @param scope - The scope the action needs.
 * @returns True once `me` answers with the scope.
 */
export function useRaspCan(scope: RaspScope): boolean {
  const { data: me } = useRaspMe();

  return me?.scopes.includes(scope) ?? false;
}
