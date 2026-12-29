import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Fragment, useState } from 'react';

import { IntegrationService, type ApiRiskThreshold } from '@irene/api/services/integration';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTypography } from '@irene/ui/ak-typography';
import jiraIcon from '@irene/ui/images/jira-icon.png';
import { akNotify } from '@irene/ui/notify';

import {
  isInvalidProjectError,
  isInvalidThresholdError,
} from '@/features/projects/pages/project-settings/integrations/utils/errors';

import {
  asThreshold,
  DEFAULT_THRESHOLD,
} from '@/features/projects/pages/project-settings/integrations/utils/threshold';

import { useJiraIntegration } from '@/features/projects/pages/project-settings/integrations/hooks/use-jira-integration';
import { integrationKeys } from '@/features/projects/queries/integrations';

import { IntegrationConfigDrawer } from './config-drawer';
import { IntegrationDeleteConfirm } from './delete-confirm';
import { IntegrationCard } from './integration-card';
import { JiraNoProject } from './jira-no-project';
import { JiraProjectPicker } from './jira-project-picker';
import { JiraSelectedProject } from './jira-selected-project';

interface JiraIntegrationProps {
  projectId: number | string;
  onConnectClick: () => void;
}

/**
 * The Jira project this project files its findings against.
 *
 * @param props.projectId - The project the configuration is stored against.
 * @param props.onConnectClick - Leads out to where the organization connects Jira.
 */
export function JiraIntegration({ projectId, onConnectClick }: Readonly<JiraIntegrationProps>) {
  const queryClient = useQueryClient();

  const { repo, projects, isLoading, noIntegration, securityConnected, reconnect, noAccess } =
    useJiraIntegration(projectId);

  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [projectKey, setProjectKey] = useState<string | null>(null);
  const [threshold, setThreshold] = useState<ApiRiskThreshold>(DEFAULT_THRESHOLD);

  const isPickingProject = repo === null || isEditing;
  const chosenProject = projects.find((option) => option.key === projectKey);

  // Reads every integration's state again.
  const reloadIntegrations = () =>
    queryClient.invalidateQueries({ queryKey: integrationKeys.all() });

  const saveProject = useMutation({
    mutationFn: () =>
      IntegrationService.updateJiraRepo(projectId, {
        project_key: chosenProject?.key ?? '',
        project_name: chosenProject?.name ?? '',
        risk_threshold: threshold,
      }),
    onSuccess: () => {
      setIsOpen(false);
      setIsEditing(false);

      akNotify.success(repo === null ? akMT('integratedJIRA') : akMT('projectUpdated'));

      void reloadIntegrations();
    },
    onError: (error) => {
      if (isInvalidProjectError(error)) {
        akNotify.error(akMT('invalidProject'));

        return;
      }

      if (isInvalidThresholdError(error)) {
        akNotify.error(akMT('invalidRisk'));

        return;
      }

      setIsOpen(false);
      akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'));

      void reloadIntegrations();
    },
  });

  const removeProject = useMutation({
    mutationFn: () => IntegrationService.deleteJiraRepo(projectId),
    onSuccess: () => {
      setIsConfirmingDelete(false);
      setProjectKey(null);
      setThreshold(DEFAULT_THRESHOLD);

      akNotify.success(akMT('projectRemoved'));

      void reloadIntegrations();
    },
    onError: (error) => {
      setIsConfirmingDelete(false);
      akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'));
    },
  });

  // Opens the panel on the saved project and threshold.
  const openDrawer = () => {
    setProjectKey(repo?.project_key ?? null);
    setThreshold(repo === null ? DEFAULT_THRESHOLD : asThreshold(repo.risk_threshold));
    setIsEditing(false);
    setIsConfirmingDelete(false);
    setIsOpen(true);
  };

  const jiraCard = {
    id: 'JIRA',
    title: akMT('jira'),
    description: akMT('jiraIntegrationDesc'),
    logo: jiraIcon,
    isIntegrated: (!noIntegration && !noAccess && !reconnect) || securityConnected,
    showSelectButton: repo === null && !noIntegration && !noAccess,
    selectButtonText: akMT('selectProject'),
  };

  return (
    <div data-test-jira-integration>
      <IntegrationCard
        data={jiraCard}
        isLoading={isLoading}
        onIntegrateClick={jiraCard.isIntegrated ? openDrawer : onConnectClick}
      />

      <IntegrationConfigDrawer
        title={akMT('jiraIntegration')}
        open={isOpen}
        isSaving={saveProject.isPending}
        showDeleteButton={!isPickingProject}
        noFooter={isConfirmingDelete || projects.length === 0 || securityConnected}
        onClose={() => setIsOpen(false)}
        onSave={() => (isPickingProject ? saveProject.mutate() : setIsConfirmingDelete(true))}
      >
        {projects.length === 0 ? (
          <JiraNoProject securityConnected={securityConnected} reconnect={reconnect} />
        ) : (
          <Fragment>
            {isPickingProject && (
              <Fragment>
                <AkTypography variant="h6" fontWeight="regular" color="textSecondary">
                  {akMT('otherTemplates.selectJIRAAccount')}
                </AkTypography>

                <JiraProjectPicker
                  projects={projects}
                  projectKey={projectKey}
                  threshold={threshold}
                  onProjectChange={setProjectKey}
                  onThresholdChange={setThreshold}
                />
              </Fragment>
            )}

            {!isPickingProject && isConfirmingDelete && (
              <IntegrationDeleteConfirm
                message={akMT('confirmBox.removeJIRA')}
                isDeleting={removeProject.isPending}
                onConfirm={() => removeProject.mutate()}
                onCancel={() => setIsConfirmingDelete(false)}
              />
            )}

            {!isPickingProject && !isConfirmingDelete && repo !== null && (
              <div className="flex w-full justify-between gap-5.25">
                <div className="flex flex-col gap-1.75">
                  <AkTypography variant="body2" color="textSecondary">
                    {akMT('integratedJIRA')}
                  </AkTypography>

                  <JiraSelectedProject repo={repo} />
                </div>

                <AkIconButton
                  variant="outlined"
                  aria-label={akMT('edit')}
                  onClick={() => setIsEditing(true)}
                  data-test-jira-integration-edit-button
                >
                  <AkIcon name="material-symbols:edit" />
                </AkIconButton>
              </div>
            )}

            {!isPickingProject && !isConfirmingDelete && repo === null && noAccess && (
              <div className="flex items-center gap-1.75" data-test-jira-integration-no-access>
                <AkIcon name="material-symbols:warning" className="text-danger" />

                <AkTypography color="error">{akMT('adminPermissionProject')}</AkTypography>
              </div>
            )}
          </Fragment>
        )}
      </IntegrationConfigDrawer>
    </div>
  );
}
