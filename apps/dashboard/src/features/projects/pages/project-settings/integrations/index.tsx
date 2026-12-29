import { requestHostNavigation } from '@irene/ember-bridge/host-navigation';

import { ORGANIZATION_INTEGRATIONS_PATH } from '@/features/projects/pages/project-settings/utils/navigation';

import { GithubIntegration } from './components/github-integration';
import { JiraIntegration } from './components/jira-integration';
import { ServiceNowIntegration } from './components/service-now-integration';
import { SlackIntegration } from './components/slack-integration';
import { SplunkIntegration } from './components/splunk-integration';

interface IntegrationsSettingsProps {
  projectId: number | string;
}

/**
 * The services this project reports its findings to.
 *
 * Each tile reads its own state, because an integration is connected for the
 * whole organization and configured per project, and the two can disagree.
 *
 * @param props.projectId - The project the configuration is stored against.
 */
export function IntegrationsSettings({ projectId }: Readonly<IntegrationsSettingsProps>) {
  const openOrgSettings = () => requestHostNavigation(ORGANIZATION_INTEGRATIONS_PATH);

  return (
    <div
      className="mb-5.25 border border-t-0 border-border bg-background py-5.25"
      data-test-project-settings-integrations
    >
      <div className="flex flex-wrap items-center">
        <GithubIntegration projectId={projectId} onConnectClick={openOrgSettings} />

        <JiraIntegration projectId={projectId} onConnectClick={openOrgSettings} />

        <ServiceNowIntegration projectId={projectId} onConnectClick={openOrgSettings} />

        <SplunkIntegration projectId={projectId} onConnectClick={openOrgSettings} />

        <SlackIntegration projectId={projectId} onConnectClick={openOrgSettings} />
      </div>
    </div>
  );
}
