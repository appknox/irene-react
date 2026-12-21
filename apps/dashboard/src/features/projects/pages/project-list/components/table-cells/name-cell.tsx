import { memo } from 'react';

import { AkAppIcon } from '@irene/ui/ak-app-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiProject } from '@irene/api/services/project';

/** The app's icon and the name of its most recent upload. */
const NameCellContent = function NameCell({ project }: Readonly<{ project: ApiProject }>) {
  const name = project.last_file?.name ?? '';

  return (
    <span className="flex items-center gap-2.5" data-test-project-name-cell>
      <AkAppIcon
        src={project.last_file?.icon_url ?? ''}
        alt=""
        className="size-10 border border-neutral-100 p-1.75"
      />

      <AkTypography tag="span" className="block max-w-62.5 truncate" title={name}>
        {name}
      </AkTypography>
    </span>
  );
};

export const NameCell = memo(NameCellContent);
