import { Fragment, useId } from 'react';

import { akMT, getIntl } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkPopover, AkPopoverTrigger } from '@irene/ui/ak-popover';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { cn } from '@irene/ui/cn';

import { ReportPopoverContent } from '@/features/reports/components/report-view/popover-parts';
import type { ChartDataset, ChartSeries } from '@/features/reports/utils/chart/chart-dataset';
import type { ChartModel } from '@/features/reports/utils/chart/chart-model';
import type { ChartSettings } from '@/features/reports/utils/chart/chart-settings';

import { ColorPicker } from './color-picker';
import { FieldInput, Section, Switch } from './customize-controls';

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
function SeriesSwitch({
  series,
  isHidden,
  isLast,
  onToggle,
  id,
}: Readonly<SeriesRowProps & { id?: string }>) {
  return (
    <Switch
      id={id}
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

/**
 * A severity: its fixed colour and name, its total, and the switch. The row is the switch's label,
 * so clicking anywhere on it toggles the switch, which stays put while it is the last one shown.
 */
function LockedRow(props: Readonly<SeriesRowProps & { total: string }>) {
  const { series, isHidden, isLast } = props;
  const switchId = useId();

  return (
    <label
      htmlFor={switchId}
      className={cn('flex items-center gap-2.5', !isLast && 'cursor-pointer')}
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

      <SeriesSwitch {...props} id={switchId} />
    </label>
  );
}

/** Any other series: a swatch that opens the colour picker, its name to edit, and the switch. */
function EditableRow(
  props: Readonly<SeriesRowProps & { settings: ChartSettings; onPatch: TabProps['onPatch'] }>
) {
  const { series, isHidden, settings, onPatch } = props;

  return (
    <div className="flex items-center gap-2.5" data-test-customize-series={series.key}>
      <AkPopover>
        <AkPopoverTrigger asChild>
          <AkIconButton
            title={akMT('reportModule.view.changeColor')}
            aria-label={akMT('reportModule.view.seriesColor', { name: series.label })}
            className="
              size-6 rounded-sm border-2 border-white p-0 ring-1 ring-black/18
              hover:ring-black/40
              focus-visible:ring-2 focus-visible:ring-primary
              data-[state=open]:ring-2 data-[state=open]:ring-primary
            "
            style={{ background: series.color, opacity: isHidden ? 0.4 : 1 }}
          />
        </AkPopoverTrigger>

        <ReportPopoverContent
          side="left"
          align="start"
          sideOffset={26}
          alignOffset={-12}
          className="w-62 p-3"
        >
          <p className="m-0 mb-3 text-base font-semibold text-foreground">
            {akMT('reportModule.view.seriesColor', { name: series.label })}
          </p>

          <ColorPicker
            value={settings.colors[series.key] ?? series.color}
            onChange={(hex) => onPatch({ colors: { ...settings.colors, [series.key]: hex } })}
          />
        </ReportPopoverContent>
      </AkPopover>

      <FieldInput
        value={settings.names[series.key] ?? series.label}
        aria-label={akMT('reportModule.view.seriesName', { name: series.label })}
        wrapperClassName="flex-1"
        onChange={(event) =>
          onPatch({ names: { ...settings.names, [series.key]: event.target.value } })
        }
      />

      <SeriesSwitch {...props} />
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
        <Fragment>
          {settings.hidden.length > 0 && (
            <AkButton
              variant="text"
              noPadding
              className="h-auto text-sm font-semibold"
              onClick={() => onPatch({ hidden: [] })}
            >
              {akMT('reportModule.view.showAll')}
            </AkButton>
          )}

          {akMT('reportModule.view.seriesShown', {
            shown: visibleCount,
            total: model.series.length,
          })}
        </Fragment>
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
          <LockedRow
            key={series.key}
            {...rowProps}
            total={`${getIntl().formatNumber(totals[series.key] ?? 0)} ${dataset.yTitle.toLowerCase()}`.trim()}
          />
        ) : (
          <EditableRow key={series.key} {...rowProps} settings={settings} onPatch={onPatch} />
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
