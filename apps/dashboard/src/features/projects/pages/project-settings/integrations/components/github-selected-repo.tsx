import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiGithubRepo } from '@irene/api/services/integration';

import { ThresholdTag } from './threshold-tag';

interface GithubSelectedRepoProps {
  repo: ApiGithubRepo;
}

/**
 * The repository a project files against, and the severity it files at.
 *
 * @param props.repo - The configuration held for this project.
 */
export function GithubSelectedRepo({ repo }: Readonly<GithubSelectedRepoProps>) {
  return (
    <div className="mt-3.5 flex flex-col gap-3.5">
      <div className="flex flex-col gap-1.75">
        <AkTypography variant="body2" fontWeight="bold">
          {akMT('repo')}
        </AkTypography>

        <a
          href={repo.repo_details?.html_url}
          target="_blank"
          rel="noopener noreferrer"
          className="w-fit font-mono text-primary underline"
          data-test-github-integration-repo
        >
          <AkTypography tag="span" variant="body2" color="inherit">
            {repo.account}/{repo.repo}
          </AkTypography>
        </a>
      </div>

      <div className="flex flex-col gap-1.75">
        <AkTypography variant="body2" fontWeight="bold">
          {akMT('threshold')}
        </AkTypography>

        <ThresholdTag threshold={repo.risk_threshold} />
      </div>
    </div>
  );
}
