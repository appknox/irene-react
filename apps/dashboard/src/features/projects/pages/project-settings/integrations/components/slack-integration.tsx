import { useQuery } from '@tanstack/react-query';

import { IntegrationService } from '@irene/api/services/integration';
import { akMT } from '@irene/translations/intl';
import slackIcon from '@irene/ui/images/slack-icon.png';

import {
  integrationKeys,
  slackConfigOptions,
  slackIntegrationOptions,
} from '@/features/projects/queries/integrations';

import { getThresholdSinkState } from '@/features/projects/pages/project-settings/integrations/utils/threshold-sink';
import { useOrganization } from '@/hooks/use-organization';

import { ThresholdIntegration } from './threshold-integration';

const DETAILS = { notIntegrated: 'Slack not integrated', notConnected: 'Slack not connected' };

interface SlackIntegrationProps {
  projectId: number | string;
  onConnectClick: () => void;
}

/**
 * The severity at which this project posts to the organization's Slack channel.
 *
 * The organization's own credentials are read first: a project cannot post
 * where no channel is connected, so the project's configuration is only asked
 * for once the token and the channel are both held.
 *
 * @param props.projectId - The project the configuration is stored against.
 * @param props.onConnectClick - Leads out to where the organization connects Slack.
 */
export function SlackIntegration({ projectId, onConnectClick }: Readonly<SlackIntegrationProps>) {
  const organizationId = useOrganization().selectedId();

  const integration = useQuery(slackIntegrationOptions(organizationId));

  const isConnected =
    integration.isSuccess &&
    Boolean(integration.data.api_token) &&
    Boolean(integration.data.channel_id);

  const config = useQuery(slackConfigOptions(projectId, isConnected));
  const configRefusal = getThresholdSinkState(config.error, DETAILS);

  return (
    <ThresholdIntegration
      labels={{
        id: 'Slack',
        title: akMT('slack.title'),
        description: akMT('slackIntegrationDesc'),
        logo: slackIcon,
        selectButtonText: akMT('selectThreshold'),
        drawerTitle: akMT('slackIntegration'),
        selectNote: akMT('otherTemplates.selectSlackRisk'),
        confirmRemove: akMT('confirmBox.removeSlack'),
        integratedMessage: akMT('slackIntegrated'),
        updatedMessage: akMT('slack.riskThresholdUpdated'),
        removedMessage: akMT('slack.riskThresholdRemoved'),
      }}
      config={config.data ?? null}
      state={{
        isLoading: integration.isPending || config.isLoading,
        noIntegration: !isConnected || configRefusal.noIntegration,
        noAccess: configRefusal.noAccess,
      }}
      actions={{
        queryKey: integrationKeys.slackConfig(projectId),
        saveConfig: (data) => IntegrationService.updateSlackConfig(projectId, data),
        removeConfig: () => IntegrationService.deleteSlackConfig(projectId),
      }}
      onConnectClick={onConnectClick}
    />
  );
}
