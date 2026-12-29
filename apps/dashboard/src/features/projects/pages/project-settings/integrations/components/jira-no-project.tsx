import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import PlugConnector from '@irene/ui/svgs/plug-connector.svg?react';

import { OrgSettingsLink } from './org-settings-link';

interface JiraNoProjectProps {
  securityConnected: boolean;
  reconnect: boolean;
}

/**
 * What the panel shows when there is no Jira project to choose from.
 *
 * Jira Cloud Security is linked from Jira's own side rather than from here, so
 * that state says where to go instead of offering a way out to the
 * organization's settings.
 *
 * @param props.securityConnected - Whether the organization is on Jira Cloud Security.
 * @param props.reconnect - Whether the connection exists but is broken.
 */
export function JiraNoProject({ securityConnected, reconnect }: Readonly<JiraNoProjectProps>) {
  if (securityConnected) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3.5"
        data-test-jira-integration-security-note
      >
        <PlugConnector aria-hidden="true" />

        <AkTypography variant="body2" color="textSecondary">
          {akMT('jiraSecurityProjectNote')}
        </AkTypography>
      </div>
    );
  }

  return (
    <OrgSettingsLink>
      {reconnect ? (
        <Fragment>
          {akMT('jira')} {akMT('reconnectGotoSettings')}
        </Fragment>
      ) : (
        akMT('jiraNoProject')
      )}
    </OrgSettingsLink>
  );
}
