import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkMenu, AkMenuContent, AkMenuItem, AkMenuTrigger } from '@irene/ui/ak-menu';

import type { ChartExportFormat } from './chart-export';

interface ChartDownloadMenuProps {
  onDownload: (format: ChartExportFormat) => void;
}

/**
 * The chart toolbar's Download chart control: a small button that opens a menu
 * of PNG image and SVG image.
 *
 * @param props.onDownload - Receives the chosen format.
 */
export function ChartDownloadMenu({ onDownload }: Readonly<ChartDownloadMenuProps>) {
  return (
    <AkMenu>
      <AkMenuTrigger asChild>
        <button
          type="button"
          aria-label={akMT('reportModule.view.downloadChart')}
          className="
            inline-flex h-8 cursor-pointer items-center gap-2 rounded-sm border border-border-strong
            bg-background px-3 text-md whitespace-nowrap text-foreground transition-colors
            duration-200
            hover:bg-neutral-100
            focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
          "
          data-test-chart-download
        >
          <AkIcon
            name="material-symbols:download"
            className="size-3.5 text-neutral-700"
            aria-hidden
          />

          {akMT('download')}
        </button>
      </AkMenuTrigger>

      <AkMenuContent align="end">
        <AkMenuItem onSelect={() => onDownload('png')} data-test-chart-download-png>
          {akMT('reportModule.view.pngImage')}
        </AkMenuItem>

        <AkMenuItem onSelect={() => onDownload('svg')} data-test-chart-download-svg>
          {akMT('reportModule.view.svgImage')}
        </AkMenuItem>
      </AkMenuContent>
    </AkMenu>
  );
}
