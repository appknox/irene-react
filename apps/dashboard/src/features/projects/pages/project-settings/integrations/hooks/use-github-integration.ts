import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { getApiErrorStatus } from '@irene/api/utils/errors';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import { githubRepoOptions, githubReposOptions } from '@/features/projects/queries/integrations';
import { useOrganization } from '@/hooks/use-organization';

import { getIntegrationErrorDetail } from '../utils/errors';

const NOT_INTEGRATED = 'Github not integrated';
const INTEGRATION_FAILED = 'Github integration failed';
const NO_REPOSITORY = 'No connected repository';

/**
 * Reads the GitHub repository a project files against, and the ones it could.
 *
 * The project's own configuration is read first, because the organization's
 * repository list is worth asking for only once GitHub is known to be
 * connected. A refusal that names neither a missing integration nor a missing
 * choice is reported, since nothing on the tile would otherwise say the read
 * failed.
 *
 * @param projectId - The project the configuration is stored against.
 * @returns The configuration, the repositories, and why either is missing.
 */
export function useGithubIntegration(projectId: number | string) {
  const organizationId = useOrganization().selectedId();

  const repo = useQuery(githubRepoOptions(projectId));
  const repoDetail = getIntegrationErrorDetail(repo.error);

  const repos = useQuery(
    githubReposOptions(organizationId, !repo.isPending && repoDetail !== NOT_INTEGRATED)
  );

  const reposDetail = getIntegrationErrorDetail(repos.error);
  const reposStatus = getApiErrorStatus(repos.error);
  const availableRepos = repos.data?.items ?? [];

  const reposNotIntegrated =
    reposStatus === HTTP_STATUS_CODES.NOT_FOUND && reposDetail === NOT_INTEGRATED;

  const reposFailed =
    reposStatus === HTTP_STATUS_CODES.BAD_REQUEST && reposDetail === INTEGRATION_FAILED;

  // A refusal the reader cannot act on is still worth a notice: the tile alone would read as connected.
  const unexplainedRepoError =
    repo.isError && ![NOT_INTEGRATED, INTEGRATION_FAILED, NO_REPOSITORY].includes(repoDetail);

  const unexplainedReposError = repos.isError && !reposNotIntegrated && !reposFailed;

  useEffect(() => {
    if (unexplainedRepoError) {
      akNotify.error(akMT('failedGitHubProject'));
    }
  }, [unexplainedRepoError]);

  useEffect(() => {
    if (unexplainedReposError) {
      akNotify.error(reposDetail || akMT('pleaseTryAgain'));
    }
  }, [unexplainedReposError, reposDetail]);

  return {
    repo: repo.data ?? null,
    repos: reposNotIntegrated ? [] : availableRepos,
    isLoading: repo.isPending || repos.isLoading,
    noIntegration: repoDetail === NOT_INTEGRATED ? availableRepos.length === 0 : reposNotIntegrated,

    /*
      A connection that exists but cannot be used. The server reports it either
      against the project or against the repository list, and the project can
      also report a missing integration while repositories are held, which only
      happens once that list has loaded.
    */
    reconnect:
      repoDetail === INTEGRATION_FAILED ||
      (repoDetail === NOT_INTEGRATED && availableRepos.length > 0) ||
      reposFailed,
  };
}
