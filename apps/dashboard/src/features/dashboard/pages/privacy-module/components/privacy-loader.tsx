import { akMT } from '@irene/translations/intl';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import EmptyLoadingList from '@irene/ui/svgs/empty-loading-list.svg?react';

/**
 * What a findings panel shows while its scan results are still being read.
 *
 * The same picture every list draws when it is empty, with a spinner under it,
 * so a panel does not change shape between waiting and having nothing.
 */
export function PrivacyLoader() {
  return (
    <div
      className="flex min-h-122.5 w-full flex-col items-center pt-12.25"
      data-test-privacy-loader
    >
      <EmptyLoadingList className="mb-5.5" />

      <div className="mt-3.5 flex items-center gap-2.5">
        <AkSpinner className="size-4.75" />

        <AkTypography className="max-w-75.5 text-center">{akMT('loading')}...</AkTypography>
      </div>
    </div>
  );
}
