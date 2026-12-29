import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiJiraRepo } from '@irene/api/services/integration';

import { ThresholdTag } from './threshold-tag';

interface JiraSelectedProjectProps {
  repo: ApiJiraRepo;
}

/**
 * The Jira project a project files against, and the severity it files at.
 *
 * @param props.repo - The configuration held for this project.
 */
export function JiraSelectedProject({ repo }: Readonly<JiraSelectedProjectProps>) {
  return (
    <div className="mt-3.5 flex flex-col gap-3.5" data-test-jira-integration-selected-project>
      <div className="flex flex-col gap-1.75">
        <AkTypography variant="body2" fontWeight="bold">
          {akMT('repo')}
        </AkTypography>

        <AkTypography
          variant="body2"
          color="primary"
          className="font-mono"
          data-test-jira-integration-project-key
        >
          {repo.project_key}-{repo.project_name}
        </AkTypography>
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
