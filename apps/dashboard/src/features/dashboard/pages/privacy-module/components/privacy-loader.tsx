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
    <div className="flex flex-col items-center gap-4 py-12" data-test-privacy-loader>
      <EmptyLoadingList />

      <div className="flex items-center gap-2">
        <AkSpinner className="size-5" />

        <AkTypography color="textSecondary">{akMT('loading')}...</AkTypography>
      </div>
    </div>
  );
}
