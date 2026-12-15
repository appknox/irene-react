import { akMT } from '@irene/translations/intl';
import { AkBreadcrumbs } from '@irene/ui/ak-breadcrumbs';
import { AkRouterLink } from '@irene/ui/ak-router-link';

import { PRIVACY_MODULE_PATH } from '../../utils/navigation';

interface DetailsTrailProps {
  appName?: string;
  className?: string;
}

/**
 * The breadcrumbs above one app's findings, linking back to the list.
 *
 * The second crumb is the file's name, so the trail renders as the module name
 * alone until that query resolves rather than reserving an empty crumb. The
 * link takes the trail's own colour and underlines on hover only, so both
 * crumbs render as one line.
 *
 * @param props.appName - The file being read.
 * @param props.className - Classes for the trail.
 */
export function DetailsTrail({ appName, className }: Readonly<DetailsTrailProps>) {
  const breadcrumb = { title: akMT('privacyModule.title') };

  if (!appName) {
    return <AkBreadcrumbs items={[breadcrumb]} className={className} />;
  }

  return (
    <AkBreadcrumbs
      className={className}
      items={[
        {
          ...breadcrumb,
          link: (
            <AkRouterLink to={PRIVACY_MODULE_PATH} color="inherit" underline="hover">
              {breadcrumb.title}
            </AkRouterLink>
          ),
        },
        { title: appName },
      ]}
    />
  );
}
