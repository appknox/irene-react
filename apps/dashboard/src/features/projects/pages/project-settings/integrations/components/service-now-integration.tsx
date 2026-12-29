import { useQuery } from '@tanstack/react-query';

import { IntegrationService } from '@irene/api/services/integration';
import { akMT } from '@irene/translations/intl';
import serviceNowIcon from '@irene/ui/images/service-now.png';

import { getThresholdSinkState } from '@/features/projects/pages/project-settings/integrations/utils/threshold-sink';
import { integrationKeys, serviceNowConfigOptions } from '@/features/projects/queries/integrations';

import { ThresholdIntegration } from './threshold-integration';

const DETAILS = {
  notIntegrated: 'Servicenow not integrated',
  notConnected: 'Servicenow not connected',
};

interface ServiceNowIntegrationProps {
  projectId: number | string;
  onConnectClick: () => void;
}

/**
 * The severity at which this project raises a ServiceNow incident.
 *
 * Nothing organization-wide is read: the project's own configuration already
 * reports both a missing connection and a withheld one.
 *
 * @param props.projectId - The project the configuration is stored against.
 * @param props.onConnectClick - Leads out to where the organization connects ServiceNow.
 */
export function ServiceNowIntegration({
  projectId,
  onConnectClick,
}: Readonly<ServiceNowIntegrationProps>) {
  const config = useQuery(serviceNowConfigOptions(projectId));
  const configRefusal = getThresholdSinkState(config.error, DETAILS);

  return (
    <ThresholdIntegration
      labels={{
        id: 'ServiceNow',
        title: akMT('serviceNow.title'),
        description: akMT('serviceNowIntegrationDesc'),
        logo: serviceNowIcon,
        selectButtonText: akMT('selectThreshold'),
        drawerTitle: akMT('serviceNowIntegration'),
        selectNote: akMT('otherTemplates.selectServiceNowRisk'),
        confirmRemove: akMT('confirmBox.removeServiceNow'),
        integratedMessage: akMT('integratedServiceNow'),
        updatedMessage: akMT('serviceNow.riskThresholdUpdated'),
        removedMessage: akMT('serviceNow.riskThresholdRemoved'),
      }}
      config={config.data ?? null}
      state={{
        isLoading: config.isPending,
        noIntegration: configRefusal.noIntegration,
        noAccess: configRefusal.noAccess,
      }}
      actions={{
        queryKey: integrationKeys.serviceNowConfig(projectId),
        saveConfig: (data) => IntegrationService.updateServiceNowConfig(projectId, data),
        removeConfig: () => IntegrationService.deleteServiceNowConfig(projectId),
      }}
      onConnectClick={onConnectClick}
    />
  );
}
