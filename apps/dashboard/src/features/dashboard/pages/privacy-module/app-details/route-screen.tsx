import { useNavigate, useParams } from '@tanstack/react-router';

import { PrivacyAppDetailsPage } from '.';

/** Where this app holds one app's findings, which is also where the tab is read from. */
const ROUTE_ID = '/_authenticated/dashboard/privacy-module_/$privacyProjectId/$tab' as const;

/**
 * One app's privacy findings as this app's own route draws them.
 *
 * The tab lives in the address, so choosing another navigates rather than setting state:
 * a reader can link to one set of findings and the back button walks the tabs.
 */
export function PrivacyAppDetailsScreen() {
  const navigate = useNavigate();
  const { privacyProjectId, tab } = useParams({ from: ROUTE_ID });

  return (
    <PrivacyAppDetailsPage
      privacyProjectId={privacyProjectId}
      tab={tab}
      onTabChange={(nextTab) =>
        void navigate({
          to: '/dashboard/privacy-module/$privacyProjectId/$tab',
          params: { privacyProjectId, tab: nextTab },
        })
      }
    />
  );
}
