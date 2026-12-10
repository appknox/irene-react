import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import PrivacyInProgressIllustration from '@irene/ui/svgs/privacy-in-progress.svg?react';
import PrivacyUploadIllustration from '@irene/ui/svgs/privacy-upload.svg?react';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

import { fileOptions } from '@/queries/file';
import { privacyProjectOptions } from '@/queries/privacy';
import { projectOptions } from '@/queries/project';

import { PrivacyStatus } from '../components/privacy-status';
import { ReportDrawer } from '../components/report-drawer';

import { AppSummary } from './components/app-summary';
import { DetailsNotes } from './components/details-notes';
import { DetailsTabs } from './components/details-tabs';
import { GeoTab } from './components/geo-tab';
import { PermissionsTab } from './components/permissions-tab';
import { PiiTab } from './components/pii-tab';
import { TrackersTab } from './components/trackers-tab';

import { buildPrivacyNotes } from './notes';
import { DEFAULT_PRIVACY_TAB, PRIVACY_TABS, toPrivacyTab, type PrivacyTab } from './tabs';
import { useMarkSeen } from './use-mark-seen';
import { usePiiEnabled, usePrivacyFindings } from './use-privacy-findings';

interface PrivacyAppDetailsPageProps {
  privacyProjectId?: number | string;
  tab?: string;
  onTabChange?: (tab: PrivacyTab) => void;
}

/**
 * What one app's privacy scans found.
 *
 * The four sets of findings sit under one header, because they are four
 * readings of the same scan rather than four screens. Which set is being read
 * comes from the address, so a reader can link to one.
 *
 * @param props.privacyProjectId - The app whose findings these are; nothing draws no screen.
 * @param props.tab - Which set of findings to show; the trackers by default.
 * @param props.onTabChange - Called with the set chosen, for the host that owns the address.
 */
export function PrivacyAppDetailsPage({
  privacyProjectId,
  tab,
  onTabChange,
}: Readonly<PrivacyAppDetailsPageProps>) {
  /* The host owns the address where there is one; otherwise the screen remembers. */
  const [ownTab, setOwnTab] = useState<PrivacyTab>(DEFAULT_PRIVACY_TAB);
  const activeTab = onTabChange ? toPrivacyTab(tab) : ownTab;

  const [isReportOpen, setIsReportOpen] = useState(false);
  const [areNotesDismissed, setAreNotesDismissed] = useState(false);

  const { data: privacyProject } = useQuery({
    ...privacyProjectOptions(privacyProjectId ?? ''),
    enabled: privacyProjectId !== undefined,
  });

  const fileId = privacyProject?.latest_file;
  const projectId = privacyProject?.project;

  const { data: file, isPending: isFilePending } = useQuery({
    ...fileOptions(fileId ?? ''),
    enabled: fileId !== undefined,
  });

  const { data: project, isPending: isProjectPending } = useQuery({
    ...projectOptions(projectId ?? ''),
    enabled: projectId !== undefined,
  });

  const { isPiiOn, isPiiOrgOn, isPiiUnknown } = usePiiEnabled();
  const findings = usePrivacyFindings(fileId ?? '');

  useMarkSeen({
    privacyProject,
    request: findings.piiRequest,
    kind: 'pii',
    isActive: activeTab === PRIVACY_TABS.pii,
  });

  useMarkSeen({
    privacyProject,
    request: findings.geoRequest,
    kind: 'geo',
    isActive: activeTab === PRIVACY_TABS.serverLocations,
  });

  const status = privacyProject?.latest_file_privacy_analysis_status;
  const isCompleted = status === ENUMS.PM_STATUS.COMPLETED;
  const isFailed = status === ENUMS.PM_STATUS.FAILED;

  const notes = areNotesDismissed
    ? []
    : buildPrivacyNotes({
        piiRequest: findings.piiRequest,
        geoRequest: findings.geoRequest,
        isPiiUnread: Boolean(privacyProject?.pii_highlight),
        isGeoUnread: Boolean(privacyProject?.geo_highlight),
      });

  const chooseTab = (next: PrivacyTab) => {
    setOwnTab(next);
    onTabChange?.(next);
  };

  return (
    <div className="flex flex-col" data-test-privacy-app-details-page>
      <DetailsNotes notes={notes} onDismiss={() => setAreNotesDismissed(true)} />

      <div className="flex flex-col gap-5 p-4">
        <AppSummary
          file={file}
          project={project}
          isPending={isFilePending || isProjectPending}
          report={{
            isShown: isCompleted,
            isHeld: isPiiOn && findings.isPiiRunning,
            isUnknown: isPiiUnknown,
            onOpen: () => setIsReportOpen(true),
          }}
        />

        {isFailed && (
          <div
            className="flex items-center gap-2 rounded-sm bg-danger-surface p-2"
            data-test-privacy-failed-note
          >
            <AkIcon name="material-symbols:warning" className="size-4.5 text-danger" />

            <AkTypography>{akMT('privacyModule.failedNote')}</AkTypography>
          </div>
        )}

        {isFailed && (
          <PrivacyStatus
            illustration={<PrivacyUploadIllustration />}
            heading={akMT('privacyModule.failedHeading')}
            description={akMT('privacyModule.failedDescription')}
          />
        )}

        {!isCompleted && !isFailed && (
          <PrivacyStatus
            illustration={<PrivacyInProgressIllustration />}
            heading={akMT('privacyModule.inProgressHeading')}
            description={akMT('privacyModule.inProgressDescription')}
          />
        )}

        {isCompleted && (
          <div className="flex flex-col gap-3">
            <DetailsTabs
              tab={activeTab}
              onTabChange={chooseTab}
              counts={{
                trackers: findings.trackerCount,
                permissions: findings.permissionCount,
                geo: findings.geoCount,
                pii: findings.piiCount,
              }}
              badges={{ geo: findings.hasGeoFindings, pii: findings.hasPiiFindings }}
              unread={{
                geo: Boolean(privacyProject?.geo_highlight),
                pii: Boolean(privacyProject?.pii_highlight),
              }}
              isPiiShown={isPiiOrgOn}
            />

            <div className="rounded-sm border border-border bg-background">
              {activeTab === PRIVACY_TABS.trackers && (
                <TrackersTab request={findings.trackerRequest} />
              )}

              {activeTab === PRIVACY_TABS.dangerPerms && (
                <PermissionsTab request={findings.permissionRequest} />
              )}

              {activeTab === PRIVACY_TABS.serverLocations && (
                <GeoTab request={findings.geoRequest} />
              )}

              {activeTab === PRIVACY_TABS.pii && (
                <PiiTab
                  request={findings.piiRequest}
                  isPiiOn={isPiiOn}
                  isPiiUnknown={isPiiUnknown}
                />
              )}
            </div>
          </div>
        )}
      </div>

      <ReportDrawer
        fileId={isReportOpen ? (fileId ?? null) : null}
        projectId={projectId ?? null}
        onClose={() => setIsReportOpen(false)}
      />
    </div>
  );
}
