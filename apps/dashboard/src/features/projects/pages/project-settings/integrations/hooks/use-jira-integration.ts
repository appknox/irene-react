import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { getApiErrorStatus } from '@irene/api/utils/errors';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import { jiraProjectsOptions, jiraRepoOptions } from '@/features/projects/queries/integrations';
import { useOrganization } from '@/hooks/use-organization';

import { getIntegrationErrorDetail } from '../utils/errors';

const NOT_INTEGRATED = 'JIRA not integrated';
const SECURITY_INTEGRATED = 'JIRA Cloud Security integrated';
const INTEGRATION_FAILED = 'JIRA integration failed';
const NO_PROJECT = 'No connected JIRA project';

const HANDLED_DETAILS = [NOT_INTEGRATED, SECURITY_INTEGRATED, INTEGRATION_FAILED, NO_PROJECT];

/**
 * Reads the Jira project this project files against, and the ones it could.
 *
 * The same 404 carries three different meanings, told apart by the sentence the
 * server sends with it: Jira was never connected, Jira Cloud Security is
 * connected instead, or the connection itself is broken.
 *
 * @param projectId - The project the configuration is stored against.
 * @returns The configuration, the Jira projects, and why either is missing.
 */
export function useJiraIntegration(projectId: number | string) {
  const organizationId = useOrganization().selectedId();

  const repo = useQuery(jiraRepoOptions(projectId));
  const detail = getIntegrationErrorDetail(repo.error);

  const noIntegrationFromRepo = detail === NOT_INTEGRATED || detail === SECURITY_INTEGRATED;

  const projects = useQuery(
    jiraProjectsOptions(organizationId, !repo.isPending && !noIntegrationFromRepo)
  );

  const projectsStatus = getApiErrorStatus(projects.error);
  const noAccess = projectsStatus === HTTP_STATUS_CODES.FORBIDDEN;
  const noIntegrationFromProjects = projectsStatus === HTTP_STATUS_CODES.NOT_FOUND;

  const unexplainedRepoError = repo.isError && !HANDLED_DETAILS.includes(detail);

  const unexplainedProjectsError =
    projects.isError && projectsStatus !== undefined && !noAccess && !noIntegrationFromProjects;

  const projectsDetail = getIntegrationErrorDetail(projects.error);

  useEffect(() => {
    if (unexplainedRepoError) {
      akNotify.error(akMT('fetchJiraProjectFailed'));
    }
  }, [unexplainedRepoError]);

  useEffect(() => {
    if (unexplainedProjectsError) {
      akNotify.error(projectsDetail || akMT('pleaseTryAgain'));
    }
  }, [unexplainedProjectsError, projectsDetail]);

  return {
    repo: repo.data ?? null,
    projects: projects.data?.items ?? [],
    isLoading: repo.isPending || projects.isLoading,
    noIntegration: noIntegrationFromRepo || noIntegrationFromProjects,
    securityConnected: detail === SECURITY_INTEGRATED,
    reconnect: detail === INTEGRATION_FAILED,
    noAccess,
  };
}
