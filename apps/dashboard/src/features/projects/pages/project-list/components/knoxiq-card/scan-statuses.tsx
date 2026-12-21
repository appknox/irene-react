import { DateTimeFormat, formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkIcon } from '@irene/ui/ak-icon';
import { SCAN_ICON } from '@irene/ui/ak-project-card/helpers';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import type { ApiProject, ApiProjectLastFile } from '@irene/api/services/project';

import {
  manualScanState,
  scanState,
} from '@/features/projects/pages/project-list/components/scan-state';

import { isManualScanAvailable } from '@/relations/project';

interface ScanStatusesProps {
  project: ApiProject;
  lastFile: ApiProjectLastFile | undefined;
}

/**
 * How far each scan of the file has got, as a chip apiece, and when the file
 * was uploaded.
 *
 * The KnoxIQ card names the scans by their discipline rather than by what they
 * do, so `SAST` and `DAST` stand where the card it replaces reads static and
 * dynamic.
 *
 * @param props.project - The project the file belongs to, which says whether a penetration test is offered.
 * @param props.lastFile - The upload, absent on a project nothing has been uploaded to.
 */
export function ScanStatuses({ project, lastFile }: Readonly<ScanStatusesProps>) {
  const scans = [
    { key: 'sast', label: akMT('sast'), state: scanState(lastFile?.is_static_done) },
    { key: 'dast', label: akMT('dast'), state: scanState(lastFile?.is_dynamic_done) },
    { key: 'api', label: akMT('api'), state: scanState(lastFile?.is_api_done) },
  ];

  if (isManualScanAvailable(project)) {
    scans.push({ key: 'manual', label: akMT('manual'), state: manualScanState(lastFile) });
  }

  return (
    <div className="flex w-full flex-col px-7">
      <div
        className="flex w-full items-center justify-between gap-2 border-y border-border p-2"
        data-test-knoxiq-scan-statuses
      >
        <div className="flex flex-wrap items-center gap-1.75">
          {scans.map((scan) => (
            <AkChip
              key={scan.key}
              size="small"
              variant="semi-filled"
              color={scan.state === 'done' ? 'success' : 'default'}
              label={scan.label}
              fontWeight="medium"
              className="rounded-full bg-background-subtle"
              icon={<AkIcon name={SCAN_ICON[scan.state]} />}
              data-test-knoxiq-scan-status={scan.key}
            />
          ))}
        </div>

        <AkTooltip
          side="bottom"
          arrow
          title={formatDateTime(lastFile?.created_on, DateTimeFormat.llll)}
        >
          <AkIcon
            name="mdi:calendar-month-outline"
            className="size-5.25 text-foreground"
            data-test-knoxiq-created-on
          />
        </AkTooltip>
      </div>
    </div>
  );
}
