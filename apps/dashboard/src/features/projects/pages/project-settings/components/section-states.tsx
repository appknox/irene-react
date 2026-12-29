import { akMT } from '@irene/translations/intl';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import TeamsEmpty from '@irene/ui/svgs/teams-empty.svg?react';

/**
 * What a settings table shows while its first page loads.
 *
 * Drawn in place of the table rather than over it, because the table has no
 * height of its own until its rows land.
 */
export function SectionLoader() {
  return (
    <div
      className="
        flex w-full items-center justify-center gap-2.5 rounded-xs border border-border
        bg-background-subtle p-7
      "
      data-test-project-settings-section-loader
    >
      <AkSpinner className="size-4" />

      <AkTypography color="textSecondary">{akMT('loading')}...</AkTypography>
    </div>
  );
}

interface SectionEmptyProps {
  text: string;
}

/**
 * What a settings table shows when it holds nothing.
 *
 * @param props.text - What is missing, named in the reader's own words.
 */
export function SectionEmpty({ text }: Readonly<SectionEmptyProps>) {
  return (
    <div
      className="
        box-border flex min-h-37.5 w-full flex-col items-center justify-center gap-3.5 rounded-xs
        border border-border p-5.25
      "
      data-test-project-settings-section-empty
    >
      <TeamsEmpty aria-hidden="true" className="h-30" />

      <AkTypography variant="h6">{text}</AkTypography>
    </div>
  );
}
