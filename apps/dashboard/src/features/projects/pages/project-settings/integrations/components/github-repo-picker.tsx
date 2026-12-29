import { useMemo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkListbox } from '@irene/ui/ak-listbox';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiGithubRepoDetails, ApiRiskThreshold } from '@irene/api/services/integration';

import { ThresholdSelect } from './threshold-select';

interface GithubRepoPickerProps {
  repos: ApiGithubRepoDetails[];
  repo: string | null;
  threshold: ApiRiskThreshold;
  onRepoChange: (fullName: string) => void;
  onThresholdChange: (threshold: ApiRiskThreshold) => void;
}

/**
 * Where a GitHub repository and the severity to file at are chosen.
 *
 * An organization's account can hold several hundred repositories, which the
 * list draws as plain rows so that it opens at once however many there are.
 *
 * @param props.repos - Every repository the organization's account can file against.
 * @param props.repo - The chosen repository, by its full name.
 * @param props.threshold - The chosen severity.
 * @param props.onRepoChange - Called with the repository chosen.
 * @param props.onThresholdChange - Called with the severity chosen.
 */
export function GithubRepoPicker({
  repos,
  repo,
  threshold,
  onRepoChange,
  onThresholdChange,
}: Readonly<GithubRepoPickerProps>) {
  const repoOptions = useMemo(
    () => repos.map((option) => ({ value: option.full_name, label: option.full_name })),
    [repos]
  );

  return (
    <div className="flex w-full flex-col gap-5.25">
      <div className="flex w-2/3 flex-col gap-1.75">
        <AkTypography tag="h6" variant="h6">
          {akMT('repo')}
        </AkTypography>

        <AkListbox
          options={repoOptions}
          value={repo}
          placeholder={akMT('selectRepo')}
          listLabel={akMT('repo')}
          onValueChange={onRepoChange}
          className="w-full"
          data-test-github-integration-repo-select
        />
      </div>

      <ThresholdSelect value={threshold} onChange={onThresholdChange} className="w-full" />
    </div>
  );
}
