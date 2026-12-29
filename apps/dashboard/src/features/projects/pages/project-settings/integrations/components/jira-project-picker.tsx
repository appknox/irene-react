import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiJiraProject, ApiRiskThreshold } from '@irene/api/services/integration';

import { ThresholdSelect } from './threshold-select';

interface JiraProjectPickerProps {
  projects: ApiJiraProject[];
  projectKey: string | null;
  threshold: ApiRiskThreshold;
  onProjectChange: (key: string) => void;
  onThresholdChange: (threshold: ApiRiskThreshold) => void;
}

/**
 * Where a Jira project and the severity to file at are chosen.
 *
 * @param props.projects - Every Jira project the organization's account can file against.
 * @param props.projectKey - The chosen Jira project, by its key.
 * @param props.threshold - The chosen severity.
 * @param props.onProjectChange - Called with the Jira project key chosen.
 * @param props.onThresholdChange - Called with the severity chosen.
 */
export function JiraProjectPicker({
  projects,
  projectKey,
  threshold,
  onProjectChange,
  onThresholdChange,
}: Readonly<JiraProjectPickerProps>) {
  return (
    <div className="flex w-full flex-col gap-5.25">
      <div className="flex w-2/3 flex-col gap-1.75">
        <AkTypography tag="h6" variant="h6">
          {akMT('repo')}
        </AkTypography>

        <AkSelect value={projectKey ?? undefined} onValueChange={onProjectChange}>
          <AkSelectTrigger className="w-full" data-test-jira-integration-project-select>
            <AkSelectValue placeholder={akMT('selectRepo')} />
          </AkSelectTrigger>

          <AkSelectContent>
            {projects.map((option) => (
              <AkSelectItem key={option.key} value={option.key}>
                {option.key}-{option.name}
              </AkSelectItem>
            ))}
          </AkSelectContent>
        </AkSelect>
      </div>

      <div className="w-1/3">
        <ThresholdSelect value={threshold} onChange={onThresholdChange} className="w-full" />
      </div>

      <AkDivider color="dark" />

      <AkTypography variant="body2" color="textSecondary" data-test-jira-integration-note>
        <strong>{akMT('note')}:</strong> {akMT('otherTemplates.selectJIRAAccountNote')}
      </AkTypography>
    </div>
  );
}
