import { useQuery } from '@tanstack/react-query';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppsOptions } from '@/features/rasp/queries/common';

/**
 * The app a Policy tab works on: the one the address names (`?app=`), else
 * the first enrolled app once the apps are read. An address naming an app the
 * tenant does not have is kept, so rasp-api's refusal says so.
 *
 * @param app - The app in the address, if any.
 * @returns The apps query, and the app chosen; empty while there is none.
 */
export function useRaspPolicyApp(app: string | undefined) {
  const apps = useQuery(raspAppsOptions(useRaspOrganizationId()));

  return { apps, appId: app ?? apps.data?.[0]?.appId ?? '' };
}
