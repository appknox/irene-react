import { AkMessageTranslate } from '@irene/translations/ak-message-translate';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDrawerTitle } from '@irene/ui/ak-drawer';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';

import { AxesSection } from './customize-axes';
import { DataSection, DisplaySection } from './customize-display';
import { NumbersSection } from './customize-numbers';
import { SeriesSection, type TabProps } from './customize-series';

interface CustomizePanelProps extends TabProps {
  /** Whether anything differs from how the report drew the chart. */
  isEdited: boolean;
  /** The name of the type on screen. */
  typeLabel: string;
  onReset: () => void;
  onClose: () => void;
}

/**
 * The Customize panel, as the design draws it over the chart card: a grey
 * header with Customize chart and close, a note on how changes apply, then
 * Data, Series, Display, Axes and Numbers one under another, with Reset to
 * default and Done at the foot. Settings apply as they change; the X and Done
 * close it, and the drawer it sits in closes it on Escape. Its heading names
 * that drawer.
 *
 * @param props.isEdited - Whether there is anything to reset.
 * @param props.typeLabel - The name of the chart type on screen.
 * @param props.onReset - Puts every setting back.
 * @param props.onClose - Closes the panel.
 */
export function CustomizePanel({
  isEdited,
  typeLabel,
  onReset,
  onClose,
  ...section
}: Readonly<CustomizePanelProps>) {
  return (
    <aside
      aria-label={akMT('reportModule.view.customizeChartPanel')}
      className="flex h-full w-full flex-col bg-background text-foreground"
      data-test-customize-panel
    >
      <header
        className="
          flex h-14.25 shrink-0 items-center justify-between gap-2 border-b border-border
          bg-background-subtle px-4.5
        "
      >
        <AkDrawerTitle asChild>
          <h2 className="m-0 text-base leading-5 font-bold">
            {akMT('reportModule.view.customizeChartPanel')}
          </h2>
        </AkDrawerTitle>

        <AkIconButton
          size="small"
          aria-label={akMT('reportModule.view.closeCustomize')}
          className="-mr-1.5 rounded-sm hover:bg-neutral-200"
          onClick={onClose}
          data-test-customize-close
        >
          <AkIcon name="lucide:x" aria-hidden />
        </AkIconButton>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <p
          className="
            m-0 mx-4.5 mt-3.5 flex gap-2 rounded-sm bg-neutral-100 px-3 py-2.5 text-sm leading-4.5
            text-neutral-700
          "
          data-test-customize-info
        >
          <AkIcon
            name="lucide:info"
            className="mt-0.5 size-3.5 shrink-0 text-neutral-600"
            aria-hidden
          />

          <span>
            <AkMessageTranslate id="reportModule.view.customizeInfo" values={{ type: typeLabel }} />
          </span>
        </p>

        <div className="mt-1.5">
          <DataSection {...section} />

          <SeriesSection {...section} />

          <DisplaySection {...section} />

          {!section.model.radial && !section.model.heat && <AxesSection {...section} />}

          <NumbersSection settings={section.settings} onPatch={section.onPatch} />
        </div>
      </div>

      <footer
        className="
          flex h-16 shrink-0 items-center justify-between gap-2 border-t border-border px-4.5
        "
      >
        <AkButton
          variant="text"
          color="neutral"
          noPadding
          disabled={!isEdited}
          className="-ml-1 h-auto px-1 text-md font-normal text-neutral-700 hover:text-foreground"
          onClick={onReset}
          data-test-customize-reset
        >
          {akMT('reportModule.view.resetToDefault')}
        </AkButton>

        <AkButton
          className="h-8.5 px-5.5 text-md font-semibold"
          onClick={onClose}
          data-test-customize-done
        >
          {akMT('reportModule.view.done')}
        </AkButton>
      </footer>
    </aside>
  );
}
