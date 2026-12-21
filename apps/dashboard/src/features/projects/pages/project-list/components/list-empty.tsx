import type { ReactNode } from 'react';

import { AkTypography } from '@irene/ui/ak-typography';
import ProjectListEmpty from '@irene/ui/svgs/project-list-empty.svg?react';

interface ListEmptyProps {
  header: ReactNode;
  subText: ReactNode;
  testId?: string;
}

/**
 * What the listing shows in place of a list: either the organization has no
 * projects at all, or nothing matches what is filtered.
 *
 * @param props.header - What the reader is being told.
 * @param props.subText - What they can do about it.
 * @param props.testId - Names the panel for the tests.
 */
export function ListEmpty({ header, subText, testId }: Readonly<ListEmptyProps>) {
  return (
    <div
      className="
        flex h-[60vh] w-full flex-col items-center justify-center rounded-xs border
        border-border-subtle bg-background
      "
      data-test-project-list-empty={testId}
    >
      <div className="flex w-1/2 flex-col items-center">
        <ProjectListEmpty aria-hidden="true" />

        <AkTypography variant="h4" fontWeight="bold" className="pt-3 pb-1">
          {header}
        </AkTypography>

        <AkTypography variant="h5" fontWeight="regular" align="center">
          {subText}
        </AkTypography>
      </div>
    </div>
  );
}
