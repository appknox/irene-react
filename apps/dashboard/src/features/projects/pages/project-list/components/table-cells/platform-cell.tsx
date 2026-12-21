import { memo } from 'react';

import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';
import type { ApiProject } from '@irene/api/services/project';

/** What the project was built for, as the mark the platform is known by. */
const PlatformCellContent = function PlatformCell({ project }: Readonly<{ project: ApiProject }>) {
  return (
    <span
      className="flex size-10 items-center justify-center p-0.75"
      data-test-project-platform-cell
    >
      <AkPlatformIcon platform={project.platform} />
    </span>
  );
};

export const PlatformCell = memo(PlatformCellContent);
