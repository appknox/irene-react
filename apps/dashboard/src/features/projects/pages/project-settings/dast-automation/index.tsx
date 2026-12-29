import { useQuery } from '@tanstack/react-query';
import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

import { projectOptions } from '@/features/projects/queries/projects';
import { useOrganization } from '@/hooks/use-organization';

import { AutomationUpsell } from './components/automation-upsell';
import { ConfigurationToggle } from './components/configuration-toggle';
import { DevicePreferences } from './components/device-preferences';
import { ScanWindow } from './components/scan-window';
import { ScenarioListV1 } from './components/scenario-list-v1';
import { ScenarioListV2 } from './components/scenario-list-v2';
import { SettingsSkeleton } from './components/settings-skeleton';

interface DastAutomationSettingsProps {
  projectId: string;
  onOpenScenario: (scenarioId: number) => void;
  onOpenScenarioV2: (scenarioId: number) => void;
}

/**
 * When this project's dynamic scans run on their own, on what device, and
 * following which scenarios.
 *
 * Which generation of scenarios is drawn is not a choice: an account with the
 * security permission sees both, an organization with AI DAST sees only the
 * second, and everyone else only the first.
 *
 * @param props.projectId - The project these settings belong to.
 * @param props.onOpenScenario - Opens one first-generation scenario.
 * @param props.onOpenScenarioV2 - Opens one second-generation scenario.
 */
export function DastAutomationSettings({
  projectId,
  onOpenScenario,
  onOpenScenarioV2,
}: Readonly<DastAutomationSettingsProps>) {
  const organization = useOrganization();
  const { data: project, isPending: isProjectPending } = useQuery(projectOptions(projectId));

  const profileId = project?.active_profile_id ?? null;
  const hasDastAutomation = organization.features().dynamicscan_automation;
  const hasSecurityPermission = organization.hasSecurityPermission();
  const isAiDastEnabled = organization.aiFeatures().ai_dast;
  const showsScanWindow = isAiDastEnabled || hasSecurityPermission;

  return (
    <div
      className="mb-5.25 flex flex-col border border-t-0 border-border bg-background py-5.25"
      data-test-project-settings-dast-automation
    >
      <div className="flex flex-col gap-4.5 px-5.25">
        <div className="mb-1.75 flex items-center gap-1.75">
          <AkTypography tag="h3" variant="h5">
            {akMT('dynamicScanAutomation')}
          </AkTypography>

          <AkChip
            size="small"
            variant="semi-filled"
            color="warn"
            label={akMT('beta')}
            icon={<AkIcon name="material-symbols:build" />}
          />
        </div>

        {!hasDastAutomation && <AutomationUpsell />}

        {hasDastAutomation && isProjectPending && (
          <SettingsSkeleton showsScanWindow={showsScanWindow} />
        )}

        {hasDastAutomation && profileId !== null && (
          <div className="flex w-full flex-col">
            <AkTypography tag="h4" variant="h5" fontWeight="bold" className="pb-3.5">
              {akMT('configuration')}
            </AkTypography>

            <ConfigurationToggle profileId={profileId} />

            {showsScanWindow && (
              <Fragment>
                <AkDivider color="dark" />

                <div className="w-full py-5.25">
                  <ScanWindow profileId={profileId} />
                </div>
              </Fragment>
            )}

            <AkDivider color="dark" />

            <div className="w-9/12 py-5.25">
              <DevicePreferences projectId={projectId} profileId={profileId} />
            </div>

            <AkDivider color="dark" />

            {hasSecurityPermission && (
              <div className="w-9/12 py-5.25">
                <ScenarioListV1 projectId={projectId} onOpen={onOpenScenario} />
              </div>
            )}

            {hasSecurityPermission && <AkDivider color="dark" />}

            {(hasSecurityPermission || isAiDastEnabled) && (
              <div className="w-9/12 py-5.25">
                <ScenarioListV2
                  projectId={projectId}
                  showsGeneration={hasSecurityPermission}
                  onOpen={onOpenScenarioV2}
                />
              </div>
            )}

            {!hasSecurityPermission && !isAiDastEnabled && (
              <div className="w-9/12 py-5.25">
                <ScenarioListV1 projectId={projectId} onOpen={onOpenScenario} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
