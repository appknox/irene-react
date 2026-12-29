import { useQuery } from '@tanstack/react-query';

import { IntegrationService } from '@irene/api/services/integration';
import { akMT } from '@irene/translations/intl';
import splunkIcon from '@irene/ui/images/splunk-icon.png';

import {
  integrationKeys,
  splunkConfigOptions,
  splunkIntegrationOptions,
} from '@/features/projects/queries/integrations';

import { getThresholdSinkState } from '@/features/projects/pages/project-settings/integrations/utils/threshold-sink';
import { useOrganization } from '@/hooks/use-organization';

import { ThresholdIntegration } from './threshold-integration';

const DETAILS = { notIntegrated: 'Splunk not integrated', notConnected: 'Splunk not connected' };

interface SplunkIntegrationProps {
  projectId: number | string;
  onConnectClick: () => void;
}

/**
 * The severity at which this project posts to the organization's Splunk index.
 *
 * The project's own configuration is read first and the organization's instance
 * only after it, so a project that already holds a severity is never held up by
 * the organization-wide read.
 *
 * @param props.projectId - The project the configuration is stored against.
 * @param props.onConnectClick - Leads out to where the organization connects Splunk.
 */
export function SplunkIntegration({ projectId, onConnectClick }: Readonly<SplunkIntegrationProps>) {
  const organizationId = useOrganization().selectedId();

  const config = useQuery(splunkConfigOptions(projectId));
  const configRefusal = getThresholdSinkState(config.error, DETAILS);

  const integration = useQuery(
    splunkIntegrationOptions(organizationId, !config.isPending && !configRefusal.noIntegration)
  );

  const isConnected =
    !integration.isSuccess ||
    (Boolean(integration.data.instance_url) && Boolean(integration.data.vulnerability_index));

  return (
    <ThresholdIntegration
      labels={{
        id: 'Splunk',
        title: akMT('splunk.title'),
        description: akMT('splunkIntegrationDesc'),
        logo: splunkIcon,
        selectButtonText: akMT('selectThreshold'),
        drawerTitle: akMT('splunkIntegration'),
        selectNote: akMT('otherTemplates.selectSplunkRisk'),
        confirmRemove: akMT('confirmBox.removeSplunk'),
        integratedMessage: akMT('integratedSplunk'),
        updatedMessage: akMT('splunk.riskThresholdUpdated'),
        removedMessage: akMT('splunk.riskThresholdRemoved'),
      }}
      config={config.data ?? null}
      state={{
        isLoading: config.isPending,
        noIntegration: configRefusal.noIntegration || !isConnected,
        noAccess: configRefusal.noAccess,
      }}
      actions={{
        queryKey: integrationKeys.splunkConfig(projectId),
        saveConfig: (data) => IntegrationService.updateSplunkConfig(projectId, data),
        removeConfig: () => IntegrationService.deleteSplunkConfig(projectId),
      }}
      onConnectClick={onConnectClick}
    />
  );
}
