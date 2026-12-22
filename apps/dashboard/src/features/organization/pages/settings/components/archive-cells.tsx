import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

import {
  ORGANIZATION_ARCHIVE_GENERATED_VIA,
  ORGANIZATION_ARCHIVE_TYPE,
  type ApiOrganizationArchive,
} from '@irene/api/services/organization';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';

import { CreatedBy } from '../../service-account/components/created-by';
import { archiveStatus } from './archive-status';

dayjs.extend(relativeTime);

/* The pattern a date is written in on this table, rather than one of the locale's own. */
const ARCHIVE_DATE_FORMAT = 'DD MMM YYYY';

/** Who asked for an export: the account that did, or Appknox's own systems. */
export function GeneratedBy({ archive }: Readonly<{ archive: ApiOrganizationArchive }>) {
  if (archive.generated_via === ORGANIZATION_ARCHIVE_GENERATED_VIA.crm) {
    return (
      <AkTypography noWrap data-test-org-archive-generated-by>
        {akMT('system')}
      </AkTypography>
    );
  }

  return <CreatedBy userId={archive.generated_by} />;
}

/**
 * The span an export covers.
 *
 * @param from - The first day it covers.
 * @param to - The last.
 * @returns The span, as `01 Jan 2026 - 31 Mar 2026`.
 */
function writeSpan(from: string | null, to: string | null) {
  const start = dayjs(from).format(ARCHIVE_DATE_FORMAT);
  const end = dayjs(to).format(ARCHIVE_DATE_FORMAT);

  return `${start} - ${end}`;
}

/**
 * What the export covers: the kind, and behind a mark the span it covers.
 *
 * The span sits behind the calendar mark rather than in the row, as irene puts
 * it: the kind is what the column is read for, and the dates are asked for.
 */
export function ReportType({ archive }: Readonly<{ archive: ApiOrganizationArchive }>) {
  const isLatestScan = archive.archive_type === ORGANIZATION_ARCHIVE_TYPE.latestScan;
  const span = writeSpan(archive.from_date, archive.to_date);

  return (
    <div className="flex items-center gap-1">
      <AkTypography noWrap data-test-org-archive-report-type>
        {isLatestScan ? akMT('latestScan') : akMT('comprehensive')}
      </AkTypography>

      {/* Only a comprehensive export covers a span; the latest scan is simply the latest. */}
      {!isLatestScan && (
        <AkTooltip arrow side="bottom" title={span}>
          <AkIcon
            name="material-symbols:event"
            className="size-4 text-foreground"
            aria-label={span}
            data-test-org-archive-duration
          />
        </AkTooltip>
      )}
    </div>
  );
}

/** Where the export stands, which is also what decides whether it can be fetched. */
export function ArchiveStatus({ archive }: Readonly<{ archive: ApiOrganizationArchive }>) {
  const status = archiveStatus(archive);

  if (status === 'available') {
    return (
      <AkTypography className="text-center" data-test-org-archive-status>
        {`${akMT('expires')} ${dayjs(archive.available_until).fromNow()}`}
      </AkTypography>
    );
  }

  if (status === 'inProgress') {
    return (
      <div className="flex items-center justify-center gap-2.75" data-test-org-archive-status>
        <AkSpinner className="size-3.5" />

        <AkTypography>{`${archive.progress_percent}%`}</AkTypography>
      </div>
    );
  }

  return (
    <AkTypography className="text-center" data-test-org-archive-status>
      {status === 'expired' ? akMT('expired') : akMT('errored')}
    </AkTypography>
  );
}
