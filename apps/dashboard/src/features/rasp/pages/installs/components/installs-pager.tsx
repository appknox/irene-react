import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';

/** Props for `RaspInstallsPager`. */
interface RaspInstallsPagerProps {
  offset: number;
  shown: number;
  total: number;
  pageSize: number;
  onOffsetChange: (offset: number) => void;
}

/**
 * Where a page of installs sits among them all, and the controls that move to
 * the first page and the next.
 *
 * @param props.offset - How many installs precede the page.
 * @param props.shown - How many the page holds.
 * @param props.total - How many there are in the state chosen.
 * @param props.pageSize - How many a page holds at most.
 * @param props.onOffsetChange - Moves to the page starting at an offset.
 */
export function RaspInstallsPager({
  offset,
  shown,
  total,
  pageSize,
  onOffsetChange,
}: Readonly<RaspInstallsPagerProps>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
      <AkTypography variant="body2" color="textSecondary" data-test-rasp-installs-range>
        {akMT('rasp.installs.list.range', {
          from: shown > 0 ? offset + 1 : offset,
          to: offset + shown,
          total,
        })}
      </AkTypography>

      <div className="flex gap-2">
        <AkButton
          variant="outlined"
          color="neutral"
          size="sm"
          disabled={offset === 0}
          onClick={() => onOffsetChange(0)}
        >
          {akMT('rasp.installs.list.firstPage')}
        </AkButton>

        <AkButton
          variant="outlined"
          color="neutral"
          size="sm"
          disabled={offset + shown >= total}
          onClick={() => onOffsetChange(offset + pageSize)}
        >
          {akMT('rasp.installs.list.nextPage')}
        </AkButton>
      </div>
    </div>
  );
}
