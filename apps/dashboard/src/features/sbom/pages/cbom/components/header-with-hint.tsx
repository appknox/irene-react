import { Fragment, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPopover, AkPopoverContent, AkPopoverTrigger } from '@irene/ui/ak-popover';
import { AkTypography } from '@irene/ui/ak-typography';

/** One value a column can hold, as the column draws it, and what it means. */
interface HintValue {
  id: string;
  value: ReactNode;
  meaning: string;
}

interface HeaderWithHintProps {
  label: string;
  filter?: ReactNode;
  summary: string;
  values: readonly HintValue[];
}

/**
 * A column's name, with an icon that opens what the column and each of its values mean.
 *
 * It opens on a press rather than under the pointer, because it is too long to read while
 * holding still, and so that a keyboard and a touch screen reach it too.
 *
 * @param props.label - What the column is called.
 * @param props.filter - What narrows the list by this column, before its name.
 * @param props.summary - What the column says about an asset.
 * @param props.values - The values it can hold, in the order they are explained.
 */
export function HeaderWithHint({ label, filter, summary, values }: Readonly<HeaderWithHintProps>) {
  return (
    <span className="flex items-center gap-1.75 font-semibold whitespace-nowrap">
      {filter && <span className="-mr-0.75 flex items-center">{filter}</span>}

      {label}

      <AkPopover>
        <AkPopoverTrigger
          aria-label={akMT('sbomModule.cbom.hint.open', { column: label })}
          className="
            inline-flex cursor-pointer items-center rounded-full text-foreground-muted
            hover:text-primary
            data-[state=open]:text-primary
          "
        >
          <AkIcon name="lucide:info" className="size-4" />
        </AkPopoverTrigger>

        <AkPopoverContent
          aria-label={label}
          collisionPadding={8}
          className="max-h-(--radix-popover-content-available-height) w-85 overflow-y-auto"
        >
          <AkTypography tag="h2" variant="subtitle2">
            {label}
          </AkTypography>

          <AkTypography variant="body2" color="textSecondary">
            {summary}
          </AkTypography>

          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2">
            {values.map(({ id, value, meaning }) => (
              <Fragment key={id}>
                <AkTypography tag="dt" variant="body2" className="whitespace-nowrap">
                  {value}
                </AkTypography>

                <AkTypography tag="dd" variant="body2">
                  {meaning}
                </AkTypography>
              </Fragment>
            ))}
          </dl>
        </AkPopoverContent>
      </AkPopover>
    </span>
  );
}
