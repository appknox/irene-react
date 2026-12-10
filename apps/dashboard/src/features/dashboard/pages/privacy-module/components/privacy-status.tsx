import type { ReactNode } from 'react';

import { AkTypography } from '@irene/ui/ak-typography';

/**
 * What stands in for a panel that has nothing to show: a picture, a heading and a line of help.
 *
 * Used wherever the module has no findings to draw — a scan still running, one
 * that failed, a filter that matched nothing, or an organization that has not
 * scanned anything yet — so all of those read as one kind of answer.
 *
 * @param props.illustration - The picture above the heading.
 * @param props.heading - Why there is nothing here.
 * @param props.description - What the reader can do about it.
 */
export function PrivacyStatus({
  illustration,
  heading,
  description,
}: Readonly<{ illustration: ReactNode; heading: string; description: ReactNode }>) {
  return (
    <div className="w-full bg-background py-10.5" data-test-privacy-status>
      <div className="my-10.5 flex w-full flex-col items-center py-10.5">
        {illustration}

        <div className="mt-5.25 flex w-125 max-w-full flex-col items-center gap-2.625">
          <AkTypography variant="h5" align="center" data-test-privacy-status-heading>
            {heading}
          </AkTypography>

          <AkTypography align="center" data-test-privacy-status-description>
            {description}
          </AkTypography>
        </div>
      </div>
    </div>
  );
}
