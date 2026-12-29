import { type ReactNode } from 'react';

import { openThroughHost } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import { ORGANIZATION_INTEGRATIONS_PATH } from '@/features/projects/pages/project-settings/utils/navigation';

interface OrgSettingsLinkProps {
  children: ReactNode;
}

/**
 * A sentence that sends the reader to where the organization connects a service.
 *
 * An integration is connected once for the whole organization and only chosen
 * per project, so every state that has nothing to choose from points there.
 *
 * @param props.children - What is said before the link.
 */
export function OrgSettingsLink({ children }: Readonly<OrgSettingsLinkProps>) {
  return (
    <AkTypography variant="body2" color="textSecondary" data-test-integration-no-project>
      {children}{' '}
      <a
        href={ORGANIZATION_INTEGRATIONS_PATH}
        onClick={openThroughHost(ORGANIZATION_INTEGRATIONS_PATH)}
        className="text-primary underline"
        data-test-integration-org-settings-link
      >
        {akMT('clickingHere')}
      </a>
    </AkTypography>
  );
}
