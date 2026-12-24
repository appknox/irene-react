import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkMenu, AkMenuContent, AkMenuItem, AkMenuTrigger } from '@irene/ui/ak-menu';
import type { ChartExportFormat } from '@/features/reports/utils/chart/chart-export';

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
        <AkButton
          variant="outlined"
          color="neutral"
          size="sm"
          aria-label={akMT('reportModule.view.downloadChart')}
          className="
            gap-2 px-3 text-md font-normal transition-colors duration-200
            hover:bg-neutral-100
            has-[>svg]:px-3
          "
          data-test-chart-download
        >
          <AkIcon
            name="material-symbols:download"
            className="size-3.5 text-neutral-700"
            aria-hidden
          />

          {akMT('download')}
        </AkButton>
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
