import type { ReactNode } from 'react';

import { AkAppIcon } from '@irene/ui/ak-app-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiProjectLastFile } from '@irene/api/services/project';

interface KnoxIqCardHeaderProps {
  lastFile: ApiProjectLastFile | undefined;
  packageName: string;
  action: ReactNode;
}

/**
 * The top of the KnoxIQ card: the app's mark, what it is called, and the
 * controls that act on it.
 *
 * It is ruled off by the scan statuses below rather than by a rule of its own,
 * and the name is given 65% of the width so the controls beside it have room
 * for the chip and the button both.
 *
 * @param props.lastFile - The upload, absent on a project nothing has been uploaded to.
 * @param props.packageName - What the app is published under.
 * @param props.action - The controls on the right.
 */
export function KnoxIqCardHeader({
  lastFile,
  packageName,
  action,
}: Readonly<KnoxIqCardHeaderProps>) {
  return (
    <header
      className="flex w-full items-center justify-between gap-2 px-7 py-5.25"
      data-test-knoxiq-card-header
    >
      <div className="flex w-[65%] min-w-0 items-center gap-1.75">
        <AkAppIcon src={lastFile?.icon_url ?? ''} alt="" className="size-11 rounded-sm" />

        <div className="flex min-w-0 flex-col">
          <AkTypography variant="h5" data-test-knoxiq-card-file-name>
            {lastFile?.name}
          </AkTypography>

          <AkTypography variant="body1" className="truncate" title={packageName}>
            {packageName}
          </AkTypography>
        </div>
      </div>

      {action}
    </header>
  );
}
