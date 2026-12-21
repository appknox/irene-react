import { memo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiProject } from '@irene/api/services/project';

import { isManualScanAvailable, manualScanIsRequested } from '@/relations/project';

const DONE_ICON = 'material-symbols:check-circle';
const PENDING_ICON = 'material-symbols:circle-outline';

/**
 * Which scans the project's most recent upload has been through.
 *
 * Penetration testing is only shown where the project can ask for one. Its
 * mark is a timer while a request is outstanding, rather than the empty ring
 * the other scans use, because it is waiting on a person rather than a worker.
 */
const ScanStatusCellContent = function ScanStatusCell({
  project,
}: Readonly<{ project: ApiProject }>) {
  const file = project.last_file;

  const scans = [
    { key: 'sast', label: akMT('sast'), isDone: Boolean(file?.is_static_done) },
    { key: 'dast', label: akMT('dast'), isDone: Boolean(file?.is_dynamic_done) },
    { key: 'api', label: akMT('api'), isDone: Boolean(file?.is_api_done) },
  ];

  const manualIsDone = Boolean(file?.is_manual_done);
  const manualIsRequested = file ? manualScanIsRequested(file) : false;
  const manualPendingIcon = manualIsRequested ? 'material-symbols:timer-outline' : PENDING_ICON;

  return (
    <span
      className="flex w-full items-center justify-between gap-1.75"
      data-test-project-scan-status-cell
    >
      {scans.map((scan) => (
        <span
          key={scan.key}
          className="flex items-center gap-1"
          data-test-project-scan-status={scan.key}
        >
          <AkIcon
            name={scan.isDone ? DONE_ICON : PENDING_ICON}
            className="size-4.75 text-success"
          />

          <AkTypography tag="span" variant="body2">
            {scan.label}
          </AkTypography>
        </span>
      ))}

      {isManualScanAvailable(project) && (
        <span className="flex items-center gap-1" data-test-project-scan-status="manual">
          <AkIcon
            name={manualIsDone ? DONE_ICON : manualPendingIcon}
            className="size-4.75 text-success"
          />

          <AkTypography tag="span" variant="body2">
            {akMT('pt')}
          </AkTypography>
        </span>
      )}
    </span>
  );
};

export const ScanStatusCell = memo(ScanStatusCellContent);
