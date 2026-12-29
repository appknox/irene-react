import type { ReactNode } from 'react';
import { AkTypography } from '@irene/ui/ak-typography';

interface SuccessPanelProps {
  message: string;
  illustration: ReactNode;
  testId: string;
}

/**
 * What the drawer shows once a severity has been saved or cleared.
 *
 * @param props.message - What was done, in the reader's own words.
 * @param props.illustration - The drawing above it.
 * @param props.testId - Names which outcome this is, for the tests.
 */
export function SuccessPanel({ message, illustration, testId }: Readonly<SuccessPanelProps>) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-5.25 px-5.25 py-10.5"
      data-test-override-drawer-success={testId}
    >
      {illustration}

      <AkTypography variant="h6" fontWeight="medium" align="center" className="max-w-87.5">
        {message}
      </AkTypography>
    </div>
  );
}
