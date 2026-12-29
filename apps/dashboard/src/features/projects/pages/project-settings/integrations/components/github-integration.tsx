import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Fragment, useState } from 'react';

import { IntegrationService, type ApiRiskThreshold } from '@irene/api/services/integration';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTypography } from '@irene/ui/ak-typography';
import githubIcon from '@irene/ui/images/github-icon.png';
import { akNotify } from '@irene/ui/notify';

import {
  isInvalidProjectError,
  isInvalidThresholdError,
} from '@/features/projects/pages/project-settings/integrations/utils/errors';

import {
  asThreshold,
  DEFAULT_THRESHOLD,
} from '@/features/projects/pages/project-settings/integrations/utils/threshold';

import { useGithubIntegration } from '@/features/projects/pages/project-settings/integrations/hooks/use-github-integration';
import { integrationKeys } from '@/features/projects/queries/integrations';

import { IntegrationConfigDrawer } from './config-drawer';
import { IntegrationDeleteConfirm } from './delete-confirm';
import { GithubRepoPicker } from './github-repo-picker';
import { GithubSelectedRepo } from './github-selected-repo';
import { IntegrationCard } from './integration-card';
import { OrgSettingsLink } from './org-settings-link';

interface GithubIntegrationProps {
  projectId: number | string;
  onConnectClick: () => void;
}

/**
 * The GitHub repository this project files its findings against.
 *
 * @param props.projectId - The project the configuration is stored against.
 * @param props.onConnectClick - Leads out to where the organization connects GitHub.
 */
export function GithubIntegration({ projectId, onConnectClick }: Readonly<GithubIntegrationProps>) {
  const queryClient = useQueryClient();
  const { repo, repos, isLoading, noIntegration, reconnect } = useGithubIntegration(projectId);

  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [selectedRepoName, setSelectedRepoName] = useState<string | null>(null);
  const [threshold, setThreshold] = useState<ApiRiskThreshold>(DEFAULT_THRESHOLD);

  const isPickingRepo = repo === null || isEditing;
  const chosenRepo = repos.find((option) => option.full_name === selectedRepoName);

  // Reads the project's repository and every integration's state again.
  const reloadGithubRepo = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: integrationKeys.githubRepo(projectId) }),
      queryClient.invalidateQueries({ queryKey: integrationKeys.all() }),
    ]);

  const saveRepo = useMutation({
    mutationFn: () =>
      IntegrationService.updateGithubRepo(projectId, {
        account: chosenRepo?.owner.login ?? '',
        repo: chosenRepo?.name ?? '',
        risk_threshold: threshold,
      }),
    onSuccess: () => {
      setIsOpen(false);
      setIsEditing(false);

      akNotify.success(repo === null ? akMT('repoIntegrated') : akMT('projectUpdated'));

      void reloadGithubRepo();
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

      void reloadGithubRepo();
    },
  });

  const removeRepo = useMutation({
    mutationFn: () => IntegrationService.deleteGithubRepo(projectId),
    onSuccess: () => {
      setIsConfirmingDelete(false);
      setSelectedRepoName(null);
      setThreshold(DEFAULT_THRESHOLD);

      akNotify.success(akMT('projectRemoved'));

      void reloadGithubRepo();
    },
    onError: (error) => {
      setIsConfirmingDelete(false);
      akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'));
    },
  });

  // Opens the panel on the saved repository and threshold.
  const openDrawer = () => {
    setSelectedRepoName(repo?.repo_details?.full_name ?? null);
    setThreshold(repo === null ? DEFAULT_THRESHOLD : asThreshold(repo.risk_threshold));
    setIsEditing(false);
    setIsConfirmingDelete(false);
    setIsOpen(true);
  };

  const githubCard = {
    id: 'Github',
    title: akMT('github'),
    description: akMT('githubIntegrationDesc'),
    logo: githubIcon,
    isIntegrated: !noIntegration && !reconnect,
    showSelectButton: repo === null && !noIntegration && !reconnect,
    selectButtonText: akMT('selectProject'),
  };

  return (
    <div data-test-github-integration>
      <IntegrationCard
        data={githubCard}
        isLoading={isLoading}
        onIntegrateClick={githubCard.isIntegrated ? openDrawer : onConnectClick}
      />

      <IntegrationConfigDrawer
        title={akMT('githubIntegration')}
        open={isOpen}
        isSaving={saveRepo.isPending}
        showDeleteButton={!isPickingRepo}
        noFooter={isConfirmingDelete || repos.length === 0}
        onClose={() => setIsOpen(false)}
        onSave={() => (isPickingRepo ? saveRepo.mutate() : setIsConfirmingDelete(true))}
      >
        {repos.length === 0 ? (
          <OrgSettingsLink>{akMT('githubNoProject')}</OrgSettingsLink>
        ) : (
          <Fragment>
            {isPickingRepo && (
              <Fragment>
                <AkTypography variant="h6" fontWeight="regular" color="textSecondary">
                  {akMT('otherTemplates.selectGHRepo')}
                </AkTypography>

                <GithubRepoPicker
                  repos={repos}
                  repo={selectedRepoName}
                  threshold={threshold}
                  onRepoChange={setSelectedRepoName}
                  onThresholdChange={setThreshold}
                />
              </Fragment>
            )}

            {!isPickingRepo && isConfirmingDelete && (
              <IntegrationDeleteConfirm
                message={akMT('confirmBox.removeProject')}
                isDeleting={removeRepo.isPending}
                onConfirm={() => removeRepo.mutate()}
                onCancel={() => setIsConfirmingDelete(false)}
              />
            )}

            {!isPickingRepo && !isConfirmingDelete && repo !== null && repo.account !== '' && (
              <div className="flex w-full justify-between gap-5.25">
                <div className="flex flex-col">
                  <AkTypography variant="body2" color="textSecondary">
                    {akMT('integratedGithub')}
                  </AkTypography>

                  <GithubSelectedRepo repo={repo} />
                </div>

                <AkIconButton
                  variant="outlined"
                  aria-label={akMT('edit')}
                  onClick={() => setIsEditing(true)}
                  data-test-github-integration-edit-button
                >
                  <AkIcon name="material-symbols:edit" />
                </AkIconButton>
              </div>
            )}
          </Fragment>
        )}
      </IntegrationConfigDrawer>
    </div>
  );
}
