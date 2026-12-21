import { akMT } from '@irene/translations/intl';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import EmptyLoadingList from '@irene/ui/svgs/empty-loading-list.svg?react';

/** What the listing shows while a page is being fetched, in place of the list itself. */
export function ListLoader() {
  return (
    <div
      className="
        flex min-h-122.5 w-full flex-col items-center rounded-xs border border-border-subtle
        bg-background pt-12.25
      "
      data-test-project-list-loader
    >
      <EmptyLoadingList aria-hidden="true" className="mb-5.5" />

      <div className="mt-3.5 flex items-center gap-2.5">
        <AkSpinner className="size-4.75" />

        <AkTypography align="center" className="max-w-75.5">
          {`${akMT('loading')}...`}
        </AkTypography>
      </div>
    </div>
  );
}
