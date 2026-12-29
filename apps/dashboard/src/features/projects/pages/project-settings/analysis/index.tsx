import { useQuery } from '@tanstack/react-query';
import { Fragment } from 'react';

import { AkDivider } from '@irene/ui/ak-divider';

import { projectOptions } from '@/features/projects/queries/projects';
import { useOrganization } from '@/hooks/use-organization';

import { EmailNotifications } from './components/email-notifications';
import { KnoxIqPreference } from './components/knoxiq-preference';
import { RegulatoryPreference } from './components/regulatory-preference';
import { ReportPreference } from './components/report-preference';
import { ToggleAnalysis } from './components/toggle-analysis';
import { VulnerabilityList } from './components/vulnerability-list';

interface AnalysisSettingsProps {
  projectId: string;
}

/**
 * The analysis settings of one project.
 *
 * Three blocks are withheld: the KnoxIQ review preference unless the
 * organization holds KnoxIQ, the manual-scan line of the report preference
 * unless the project may be scanned by hand, and the overridden severities
 * unless the account administers the organization.
 *
 * @param props.projectId - The project whose settings these are.
 */
export function AnalysisSettings({ projectId }: Readonly<AnalysisSettingsProps>) {
  const { data: project } = useQuery(projectOptions(projectId));
  const organization = useOrganization();

  const profileId = project?.active_profile_id ?? '';
  const showsKnoxIq = organization.aiFeatures().knoxiq;

  return (
    <div
      className="mb-5.25 flex flex-col border border-t-0 border-border bg-background"
      data-test-project-settings-analysis
    >
      {showsKnoxIq && (
        <Fragment>
          <div className="px-5.25 py-3.5">
            <KnoxIqPreference profileId={profileId} />
          </div>

          <AkDivider color="dark" />
        </Fragment>
      )}

      <div className="px-5.25 py-3.5">
        <ToggleAnalysis
          projectId={projectId}
          profileId={profileId}
          showsUnknownAnalysis={project?.show_unknown_analysis === true}
          disabled={project === undefined}
        />
      </div>

      <AkDivider color="dark" />

      <div className="px-5.25 py-3.5">
        <RegulatoryPreference profileId={profileId} />
      </div>

      <AkDivider color="dark" />

      <div className="px-5.25 py-3.5">
        <EmailNotifications profileId={profileId} />
      </div>

      <AkDivider color="dark" />

      <div className="px-5.25 py-3.5">
        <ReportPreference
          profileId={profileId}
          isManualScanAvailable={project?.is_manual_scan_available === true}
        />
      </div>

      <AkDivider color="dark" />

      <div className="px-5.25 py-3.5">
        <VulnerabilityList profileId={profileId} />
      </div>
    </div>
  );
}
