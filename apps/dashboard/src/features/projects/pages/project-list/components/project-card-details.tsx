import { Fragment, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkProjectCardField, AkProjectCardRow } from '@irene/ui/ak-project-card';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import type { ApiProjectLastFile } from '@irene/api/services/project';

interface ProjectCardDetailsProps {
  lastFile: ApiProjectLastFile | undefined;
  platform: ReactNode;
}

/**
 * The upload's file id, version and version code, which both cards read the
 * same way.
 *
 * A file that is no longer active is marked beside its id, because an inactive
 * file still carries findings that are no longer being added to.
 *
 * @param props.lastFile - The upload, absent on a project nothing has been uploaded to.
 * @param props.platform - The mark for what the app runs on, read beside the file id.
 */
export function ProjectCardDetails({ lastFile, platform }: Readonly<ProjectCardDetailsProps>) {
  return (
    <Fragment>
      <AkProjectCardRow divided={false}>
        <AkProjectCardField
          label={akMT('fileID')}
          value={lastFile?.id}
          icon={
            lastFile?.is_active === false && (
              <AkTooltip title={akMT('fileInactive')} side="top" arrow>
                <AkIcon
                  name="material-symbols:error"
                  className="size-3 text-secondary"
                  data-test-project-card-inactive
                />
              </AkTooltip>
            )
          }
        />

        {platform}
      </AkProjectCardRow>

      <AkProjectCardRow>
        <AkProjectCardField
          label={akMT('version')}
          value={lastFile?.version}
          isPending={!lastFile}
        />

        {lastFile?.version_code && (
          <AkProjectCardField label={akMT('versionCodeTitleCase')} value={lastFile.version_code} />
        )}
      </AkProjectCardRow>
    </Fragment>
  );
}
