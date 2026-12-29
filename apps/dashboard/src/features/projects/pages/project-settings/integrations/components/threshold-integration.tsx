import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Fragment, useState } from 'react';

import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import type {
  ApiRiskThreshold,
  ApiThresholdConfig,
  ApiThresholdConfigRequest,
} from '@irene/api/services/integration';

import {
  asThreshold,
  DEFAULT_THRESHOLD,
} from '@/features/projects/pages/project-settings/integrations/utils/threshold';

import { isInvalidThresholdError } from '@/features/projects/pages/project-settings/integrations/utils/errors';
import type { ThresholdSinkLabels } from '@/features/projects/pages/project-settings/integrations/utils/threshold-sink';

import { IntegrationConfigDrawer } from './config-drawer';
import { IntegrationDeleteConfirm } from './delete-confirm';
import { IntegrationCard } from './integration-card';
import { ThresholdSelect } from './threshold-select';
import { ThresholdTag } from './threshold-tag';

interface ThresholdIntegrationProps {
  labels: ThresholdSinkLabels;
  config: ApiThresholdConfig | null;
  state: { isLoading: boolean; noIntegration: boolean; noAccess: boolean };
  actions: {
    queryKey: readonly unknown[];
    saveConfig: (data: ApiThresholdConfigRequest) => Promise<ApiThresholdConfig>;
    removeConfig: () => Promise<void>;
  };
  onConnectClick: () => void;
}

/**
 * An integration whose only setting is the severity it reports at.
 *
 * Slack, Splunk and ServiceNow differ only in their wording and their paths, so
 * they share this: the tile, the panel, the severity, and the step that asks
 * before the configuration is removed.
 *
 * @param props.labels - The words this integration is described by.
 * @param props.config - The configuration held for this project, absent where none is.
 * @param props.state - Whether the integration is still being read, connected, and visible.
 * @param props.actions - Saving and removing this project's configuration.
 * @param props.onConnectClick - Leads out to where the organization connects the integration.
 */
export function ThresholdIntegration({
  labels,
  config,
  state,
  actions,
  onConnectClick,
}: Readonly<ThresholdIntegrationProps>) {
  const queryClient = useQueryClient();

  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [threshold, setThreshold] = useState<ApiRiskThreshold>(DEFAULT_THRESHOLD);

  const savedThreshold = config === null ? null : asThreshold(config.risk_threshold);
  const isPickingThreshold = config === null || isEditing;

  // Reads this project's configuration again.
  const reloadConfig = () => queryClient.invalidateQueries({ queryKey: actions.queryKey });

  const saveThreshold = useMutation({
    mutationFn: () => actions.saveConfig({ risk_threshold: threshold }),
    onSuccess: () => {
      setIsOpen(false);
      setIsEditing(false);

      akNotify.success(config === null ? labels.integratedMessage : labels.updatedMessage);

      void reloadConfig();
    },
    onError: (error) => {
      if (isInvalidThresholdError(error)) {
        akNotify.error(akMT('invalidRisk'));

        return;
      }

      akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'));

      void reloadConfig();
    },
  });

  const removeConfig = useMutation({
    mutationFn: () => actions.removeConfig(),
    onSuccess: () => {
      setIsConfirmingDelete(false);
      setThreshold(DEFAULT_THRESHOLD);

      akNotify.success(labels.removedMessage);

      /*
        Reset rather than invalidated: the read that follows is refused for a
        project that holds no configuration, and a refused read keeps the data
        it already had, so the tile would go on showing the severity just
        removed.
      */
      void queryClient.resetQueries({ queryKey: actions.queryKey });
    },
    onError: (error) => {
      setIsConfirmingDelete(false);

      akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'));
    },
  });

  // Opens the panel on the saved severity.
  const openDrawer = () => {
    setThreshold(savedThreshold ?? DEFAULT_THRESHOLD);
    setIsEditing(false);
    setIsConfirmingDelete(false);
    setIsOpen(true);
  };

  const integrationCard = {
    id: labels.id,
    title: labels.title,
    description: labels.description,
    logo: labels.logo,
    isIntegrated: !state.noIntegration && !state.noAccess,
    showSelectButton: config === null && !state.noIntegration,
    selectButtonText: labels.selectButtonText,
  };

  return (
    <div data-test-threshold-integration={labels.id}>
      <IntegrationCard
        data={integrationCard}
        isLoading={state.isLoading}
        onIntegrateClick={integrationCard.isIntegrated ? openDrawer : onConnectClick}
      />

      <IntegrationConfigDrawer
        title={labels.drawerTitle}
        open={isOpen}
        isSaving={saveThreshold.isPending}
        showDeleteButton={!isPickingThreshold}
        noFooter={isConfirmingDelete}
        onClose={() => setIsOpen(false)}
        onSave={() => (isPickingThreshold ? saveThreshold.mutate() : setIsConfirmingDelete(true))}
      >
        {isPickingThreshold && (
          <Fragment>
            <AkTypography
              variant="h6"
              fontWeight="regular"
              color="textSecondary"
              data-test-threshold-integration-note
            >
              {labels.selectNote}
            </AkTypography>

            <ThresholdSelect value={threshold} onChange={setThreshold} className="w-75" />
          </Fragment>
        )}

        {!isPickingThreshold && isConfirmingDelete && (
          <IntegrationDeleteConfirm
            message={labels.confirmRemove}
            isDeleting={removeConfig.isPending}
            onConfirm={() => removeConfig.mutate()}
            onCancel={() => setIsConfirmingDelete(false)}
          />
        )}

        {!isPickingThreshold && !isConfirmingDelete && savedThreshold !== null && (
          <div className="flex w-full justify-between gap-5.25">
            <div className="flex flex-col gap-1.75">
              <AkTypography variant="body2" color="textSecondary">
                {akMT('riskThresholdIntegrationDescription')}
              </AkTypography>

              <AkTypography variant="body2" fontWeight="bold">
                {akMT('threshold')}
              </AkTypography>

              <ThresholdTag threshold={savedThreshold} />
            </div>

            <AkIconButton
              variant="outlined"
              aria-label={akMT('edit')}
              onClick={() => setIsEditing(true)}
              data-test-threshold-integration-edit-button
            >
              <AkIcon name="material-symbols:edit" />
            </AkIconButton>
          </div>
        )}
      </IntegrationConfigDrawer>
    </div>
  );
}
