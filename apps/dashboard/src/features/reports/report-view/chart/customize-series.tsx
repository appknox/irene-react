import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPopover, AkPopoverContent, AkPopoverTrigger } from '@irene/ui/ak-popover';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { cn } from '@irene/ui/cn';

import { POPOVER_CLASS } from '../popover-styles';
import { ColorPicker } from './color-picker';
import { Section, Switch } from './customize-controls';
import { FIELD_CLASS } from './customize-styles';
import type { ChartDataset, ChartSeries } from './chart-dataset';
import type { ChartModel } from './chart-model';
import type { ChartSettings } from './chart-settings';

export interface TabProps {
  dataset: ChartDataset;
  model: ChartModel;
  settings: ChartSettings;
  totals: Record<string, number>;
  onPatch: (patch: Partial<ChartSettings>) => void;
}

interface SeriesRowProps {
  series: ChartSeries;
  isHidden: boolean;
  isLast: boolean;
  onToggle: () => void;
}

/** The switch that hides or shows a series; the last one shown stays on. */
function _SeriesSwitch({ series, isHidden, isLast, onToggle }: Readonly<SeriesRowProps>) {
  return (
    <Switch
      checked={!isHidden}
      disabled={isLast}
      aria-label={
        isHidden
          ? akMT('reportModule.view.showSeries', { name: series.label })
          : akMT('reportModule.view.hideSeries', { name: series.label })
      }
      onCheckedChange={onToggle}
    />
  );
}

/** A severity: its fixed colour and name, its total, and the switch; the whole row toggles it. */
function _LockedRow(props: Readonly<SeriesRowProps & { total: string }>) {
  const { series, isHidden, isLast } = props;

  return (
    <div
      className={cn('flex items-center gap-2.5', !isLast && 'cursor-pointer')}
      onClick={(event) => {
        if (!isLast && !(event.target instanceof HTMLButtonElement)) {
          props.onToggle();
        }
      }}
      data-test-customize-series={series.key}
    >
      <span
        className="size-3 shrink-0 rounded-xs"
        style={{ background: series.color, opacity: isHidden ? 0.3 : 1 }}
      />

      <span
        className={cn(
          'flex min-w-0 flex-1 items-center gap-1.5 text-md leading-4.5',
          isHidden ? 'text-neutral-600' : 'text-foreground'
        )}
      >
        <span className="truncate">{series.label}</span>

        <AkTooltip
          title={akMT('reportModule.view.severityLockedTip')}
          side="bottom"
          align="start"
          className="w-55 leading-snug"
        >
          <span
            className="inline-flex"
            aria-label={akMT('reportModule.view.severityLocked')}
            role="img"
          >
            <AkIcon name="lucide:lock" className="size-3 text-neutral-500" aria-hidden />
          </span>
        </AkTooltip>

        <span className="truncate text-sm text-foreground-muted">{props.total}</span>
      </span>

      <_SeriesSwitch {...props} />
    </div>
  );
}

/** Any other series: a swatch that opens the colour picker, its name to edit, and the switch. */
function _EditableRow(
  props: Readonly<SeriesRowProps & { settings: ChartSettings; onPatch: TabProps['onPatch'] }>
) {
  const { series, isHidden, settings, onPatch } = props;

  return (
    <div className="flex items-center gap-2.5" data-test-customize-series={series.key}>
      <AkPopover>
        <AkPopoverTrigger asChild>
          <button
            type="button"
            title={akMT('reportModule.view.changeColor')}
            aria-label={akMT('reportModule.view.seriesColor', { name: series.label })}
            className="
              size-6 shrink-0 cursor-pointer rounded-sm border-2 border-white
              shadow-[0_0_0_1px_rgba(0,0,0,0.18)]
              hover:shadow-[0_0_0_1px_rgba(0,0,0,0.4)]
              focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
              data-[state=open]:shadow-[0_0_0_2px_var(--color-primary)]
            "
            style={{ background: series.color, opacity: isHidden ? 0.4 : 1 }}
          />
        </AkPopoverTrigger>

        <AkPopoverContent
          side="left"
          align="start"
          sideOffset={26}
          alignOffset={-12}
          className={cn(POPOVER_CLASS, 'w-62 p-3')}
        >
          <p className="m-0 mb-3 text-base font-semibold text-foreground">
            {akMT('reportModule.view.seriesColor', { name: series.label })}
          </p>

          <ColorPicker
            value={settings.colors[series.key] ?? series.color}
            onChange={(hex) => onPatch({ colors: { ...settings.colors, [series.key]: hex } })}
          />
        </AkPopoverContent>
      </AkPopover>

      <input
        value={settings.names[series.key] ?? series.label}
        aria-label={akMT('reportModule.view.seriesName', { name: series.label })}
        className={cn(FIELD_CLASS, 'flex-1')}
        onChange={(event) =>
          onPatch({ names: { ...settings.names, [series.key]: event.target.value } })
        }
      />

      <_SeriesSwitch {...props} />
    </div>
  );
}

/**
 * The Series section: which series the chart shows, and for any but
 * severities their colours and names. Severities keep theirs, so Critical
 * reads red everywhere in Appknox; at least one series stays on.
 *
 * @param props.dataset - What the chart is drawn from, for the unit.
 * @param props.model - The chart model, for the series as drawn.
 * @param props.settings - The chart settings.
 * @param props.totals - Each series' total.
 * @param props.onPatch - Changes settings.
 */
export function SeriesSection({ dataset, model, settings, totals, onPatch }: Readonly<TabProps>) {
  const visibleCount = model.visible.length;

  const toggle = (key: string) =>
    onPatch({
      hidden: settings.hidden.includes(key)
        ? settings.hidden.filter((entry) => entry !== key)
        : [...settings.hidden, key],
    });

  return (
    <Section
      title={akMT('reportModule.view.tabSeries')}
      summary={
        <>
          {settings.hidden.length > 0 && (
            <button
              type="button"
              className="
                cursor-pointer rounded-xs font-semibold text-primary
                hover:underline
                focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
              "
              onClick={() => onPatch({ hidden: [] })}
            >
              {akMT('reportModule.view.showAll')}
            </button>
          )}

          {akMT('reportModule.view.seriesShown', {
            shown: visibleCount,
            total: model.series.length,
          })}
        </>
      }
    >
      {model.series.map((series) => {
        const isHidden = settings.hidden.includes(series.key);

        const rowProps = {
          series,
          isHidden,
          isLast: !isHidden && visibleCount === 1,
          onToggle: () => toggle(series.key),
        };

        return series.locked ? (
          <_LockedRow
            key={series.key}
            {...rowProps}
            total={`${(totals[series.key] ?? 0).toLocaleString()} ${dataset.yTitle.toLowerCase()}`.trim()}
          />
        ) : (
          <_EditableRow key={series.key} {...rowProps} settings={settings} onPatch={onPatch} />
        );
      })}

      {visibleCount === 1 && (
        <p className="m-0 text-xs leading-4 text-foreground-muted">
          {akMT('reportModule.view.oneSeriesStays')}
        </p>
      )}

      {model.severityData && (
        <p className="m-0 text-xs leading-4 text-foreground-muted">
          {akMT('reportModule.view.severityLockedNote')}
        </p>
      )}
    </Section>
  );
}
