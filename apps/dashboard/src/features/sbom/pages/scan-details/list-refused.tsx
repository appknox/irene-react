import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import NoResult from '@irene/ui/svgs/no-result.svg?react';

/** Under the table, when the server refused what the search or a filter asked for. */
export function ListRefused() {
  return (
    <div
      className="flex flex-col items-center justify-center gap-1.75 py-8.75"
      data-test-sbom-list-refused
    >
      <NoResult aria-hidden />

      <AkTypography variant="h5">{akMT('errorCouldNotLoadData')}</AkTypography>
    </div>
  );
}
