import { useNavigate } from '@tanstack/react-router';

import { useOrganization } from '@/hooks/use-organization';

import { PrivacyAppListPage } from '.';
import { PRIVACY_MODULE_PATH } from './navigation';
import { PrivacyUpsellingPage } from './upselling';
import type { PrivacyAppListParams } from './list-params';
import { Route } from '@/routes/_authenticated/dashboard/privacy-module';

/**
 * The privacy module as this app's own route draws it.
 *
 * An organization that has not bought the module is shown what it is instead of a list
 * it could not fill, which is the same split the other app makes at its route.
 *
 * The address holds what the list is narrowed to, so a reload or a shared link
 * opens on the same page of the same filtered list. Narrowing replaces the entry
 * rather than adding one: the back button leaves the screen rather than walking
 * back through every keystroke.
 */
export function PrivacyModuleScreen() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const isPrivacyOn = useOrganization().features().privacy;

  if (!isPrivacyOn) {
    return <PrivacyUpsellingPage />;
  }

  const params: PrivacyAppListParams = {
    limit: search.app_limit,
    offset: search.app_offset,
    query: search.app_query,
    platform: search.app_platform,
  };

  const changeParams = (next: PrivacyAppListParams) =>
    void navigate({
      to: PRIVACY_MODULE_PATH,
      replace: true,

      search: {
        app_limit: next.limit,
        app_offset: next.offset,
        app_query: next.query,
        app_platform: next.platform,
      },
    });

  return (
    <PrivacyAppListPage
      params={params}
      onParamsChange={changeParams}
      openApp={(privacyProjectId, tab) =>
        void navigate({
          to: '/dashboard/privacy-module/$privacyProjectId/$tab',
          params: { privacyProjectId: String(privacyProjectId), tab: tab ?? 'trackers' },
        })
      }
    />
  );
}
