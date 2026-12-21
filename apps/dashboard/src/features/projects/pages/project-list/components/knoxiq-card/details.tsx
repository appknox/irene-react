import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiProject, ApiProjectLastFile } from '@irene/api/services/project';

interface KnoxIqCardDetailsProps {
  project: ApiProject;
  lastFile: ApiProjectLastFile | undefined;
}

/**
 * The upload's file id, version and version code, and what the app runs on.
 *
 * The version is the one field that arrives late, so it waits as a placeholder
 * rather than as an empty row.
 *
 * @param props.project - The project the file belongs to, which says what it runs on.
 * @param props.lastFile - The upload, absent on a project nothing has been uploaded to.
 */
export function KnoxIqCardDetails({ project, lastFile }: Readonly<KnoxIqCardDetailsProps>) {
  return (
    <div className="flex w-full flex-col px-7">
      <div
        className="flex w-full items-center justify-between gap-2 p-2"
        data-test-knoxiq-card-file-id-row
      >
        <div className="flex items-center gap-1">
          <AkTypography tag="span" variant="body1" color="textSecondary">
            {akMT('fileID')}
          </AkTypography>

          {'-'}

          <AkTypography tag="span" variant="h6">
            {lastFile?.id}
          </AkTypography>
        </div>

        <AkPlatformIcon platform={project.platform} />
      </div>

      <AkDivider className="border-divider-strong" />

      <div
        className="flex w-full items-center justify-between gap-2 p-2"
        data-test-knoxiq-card-version-row
      >
        {lastFile ? (
          <Field label={akMT('version')} value={lastFile.version} />
        ) : (
          <AkSkeleton variant="rectangular" width="100px" height="20px" />
        )}

        {lastFile?.version_code && (
          <Field label={akMT('versionCodeTitleCase')} value={lastFile.version_code} />
        )}
      </div>
    </div>
  );
}

/**
 * One label and its value, read as `Label - value`.
 *
 * The value is capped at 50px so the version and the version code sit side by
 * side on the narrowest card, and the tooltip carries the whole of it.
 */
function Field({ label, value }: Readonly<{ label: string; value: string | number }>) {
  return (
    <div className="flex min-w-0 items-center gap-1">
      <AkTypography tag="span" variant="body1" color="textSecondary">
        {`${label}`}
      </AkTypography>

      {'-'}

      <AkTooltip title={`${label} - ${value}`} arrow avoidCollisions side="right">
        <AkTypography tag="span" variant="h6" className="max-w-12.5 truncate">
          {value}
        </AkTypography>
      </AkTooltip>
    </div>
  );
}
