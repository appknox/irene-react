import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import {
  privacyAppListSearch,
  readPrivacyAppListParams,
} from '@/features/dashboard/pages/privacy-module/utils/list-params';

import {
  PRIVACY_MODULE_PATH,
  privacyAppDetailsPath,
} from '@/features/dashboard/pages/privacy-module/utils/navigation';

import { PrivacyAppListPage } from '@/features/dashboard/pages/privacy-module';
import { PrivacyAppDetailsPage } from '@/features/dashboard/pages/privacy-module/app-details';

/**
 * A screen sized to the host's main area, ignoring its padding.
 *
 * The host pads that area by 0.5em of its 14px root and its own pages cancel it
 * with a negative margin, since a page draws its own gutters and its banner is
 * full-bleed. A mounted screen does the same.
 *
 * The min-height is the host's page height, so a screen's background still
 * fills the viewport when its content is short; `grid` stretches the screen to
 * that height.
 *
 * @param props.children - The screen to render.
 */
function FullPageScreen({ children }: Readonly<{ children: ReactNode }>) {
  return <div className="-m-1.75 grid min-h-[calc(100vh-56px)]">{children}</div>;
}

/**
 * The app list, routed by the screen's own router.
 *
 * The filters and page are read from the search params and written back to
 * them, so a reload or a shared link opens the same page of the same filtered
 * list. Filtering keeps the pathname, so the address is replaced rather than
 * pushed and Back leaves the list instead of replaying every keystroke.
 */
export function PrivacyAppList() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false });

  return (
    <FullPageScreen>
      <PrivacyAppListPage
        params={readPrivacyAppListParams(search)}
        onParamsChange={(next) =>
          void navigate({ to: PRIVACY_MODULE_PATH, search: privacyAppListSearch(next) })
        }
        openApp={(privacyProjectId, tab) =>
          void navigate({ to: privacyAppDetailsPath(privacyProjectId, tab) })
        }
      />
    </FullPageScreen>
  );
}

/**
 * One app's privacy findings, with the tab read from the path.
 *
 * Each tab has its own address, so selecting one pushes a history entry and
 * Back returns to the previous tab.
 */
export function PrivacyAppDetails() {
  const navigate = useNavigate();
  const { privacyProjectId, tab } = useParams({ strict: false });

  return (
    <FullPageScreen>
      <PrivacyAppDetailsPage
        privacyProjectId={privacyProjectId}
        tab={tab}
        onTabChange={(nextTab) =>
          void navigate({ to: privacyAppDetailsPath(privacyProjectId ?? '', nextTab) })
        }
      />
    </FullPageScreen>
  );
}
