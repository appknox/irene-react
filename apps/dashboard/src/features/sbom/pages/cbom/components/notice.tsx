import type { ReactNode } from 'react';

import { AkTypography } from '@irene/ui/ak-typography';
import NoResultIllustration from '@irene/ui/svgs/no-result.svg?react';

interface CbomNoticeProps {
  title: string;
  description?: string;
  action?: ReactNode;
  isFailure?: boolean;
}

/**
 * Stands where the list would be, and says why there is none.
 *
 * @param props.title - What is the case.
 * @param props.description - What it means, or what to do about it.
 * @param props.action - A control that does something about it.
 * @param props.isFailure - Interrupts a screen reader with it, for something that went wrong.
 */
export function CbomNotice({
  title,
  description,
  action,
  isFailure = false,
}: Readonly<CbomNoticeProps>) {
  return (
    <div
      role={isFailure ? 'alert' : 'status'}
      className="flex w-full flex-col items-center gap-3 px-4.25 py-12 text-center"
      data-test-cbom-notice
    >
      <NoResultIllustration className="h-auto max-w-full" aria-hidden />

      <AkTypography tag="h2" variant="h5" className="mt-3">
        {title}
      </AkTypography>

      {description && (
        <AkTypography color="textSecondary" className="max-w-150">
          {description}
        </AkTypography>
      )}

      {action}
    </div>
  );
}
