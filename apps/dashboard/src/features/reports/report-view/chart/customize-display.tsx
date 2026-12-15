import { akMT } from '@irene/translations/intl';
import { cn } from '@irene/ui/cn';

import { isLegendShown } from './chart-model';
import { Section, SelectField, ToggleRow } from './customize-controls';
import { FIELD_CLASS } from './customize-styles';
import type { ChartSettings, ChartSort, ChartTop, ChartValues } from './chart-settings';
import type { TabProps } from './customize-series';

/** The sort choices: Most critical first only for severities; data over time keeps its order. */
const _sortOptions = (ordered: boolean, severityData: boolean) => {
  if (ordered) {
    return [{ value: 'report', label: akMT('reportModule.view.sortDate') }];
  }

  return [
    ...(severityData ? [{ value: 'severity', label: akMT('reportModule.view.sortSeverity') }] : []),
    { value: 'largest', label: akMT('reportModule.view.sortLargest') },
    { value: 'smallest', label: akMT('reportModule.view.sortSmallest') },
    { value: 'report', label: akMT('reportModule.view.sortReport') },
  ];
};

/**
 * The Data section: which categories the chart shows and in what order. Data
 * over time keeps its own order and shows every point.
 *
 * @param props.dataset - What the chart is drawn from.
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.onPatch - Changes settings.
 */
export function DataSection({ dataset, model, settings, onPatch }: Readonly<TabProps>) {
  const { ordered } = dataset;

  const sort =
    ordered || (!model.severityData && settings.sort === 'severity') ? 'report' : settings.sort;

  const top = ordered ? 'all' : settings.top;
  const isTrimmed = model.items.length < model.allCount;

  return (
    <Section title={akMT('reportModule.view.sectionData')} summary={dataset.xTitle}>
      <SelectField
        label={akMT('reportModule.view.chartSortBy')}
        value={sort}
        disabled={ordered}
        options={_sortOptions(ordered, model.severityData)}
        onChange={(value) => onPatch({ sort: value as ChartSort })}
      />

      <SelectField
        label={akMT('reportModule.view.chartShow')}
        value={top}
        disabled={ordered}
        options={[
          { value: 'auto', label: akMT('reportModule.view.auto') },
          { value: '10', label: akMT('reportModule.view.topCount', { count: 10 }) },
          { value: '25', label: akMT('reportModule.view.topCount', { count: 25 }) },
          { value: 'all', label: akMT('reportModule.view.all') },
        ]}
        hint={
          isTrimmed &&
          akMT('reportModule.view.showingOf', {
            shown: model.items.length,
            total: model.allCount,
            noun: dataset.noun,
          })
        }
        onChange={(value) => onPatch({ top: value as ChartTop })}
      />
    </Section>
  );
}

/** What Display has on, for its summary: "Values, Legend". */
const _displaySummary = (settings: ChartSettings, model: TabProps['model']) => {
  const on = [
    settings.values !== 'off' && akMT('reportModule.view.valuesShort'),
    isLegendShown(settings, model.series.length) && akMT('reportModule.view.legend'),
    model.ranking && settings.ranks && akMT('reportModule.view.rankNumbers'),
    model.percent && '100%',
    settings.goalOn &&
      !model.percent &&
      !model.radial &&
      !model.heat &&
      akMT('reportModule.view.goalLine'),
  ].filter(Boolean);

  return on.length > 0 ? on.join(', ') : akMT('reportModule.view.off');
};

/**
 * The Display section: the numbers written on the chart, stacking to 100%,
 * a ranking's place numbers, the legend, and a goal line.
 *
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.onPatch - Changes settings.
 */
export function DisplaySection({ model, settings, onPatch }: Readonly<TabProps>) {
  /* A pie, a donut and a heatmap have no stacking to 100% and no goal line. */
  const isPlain = model.radial || model.heat;

  return (
    <Section
      title={akMT('reportModule.view.tabDisplay')}
      summary={_displaySummary(settings, model)}
    >
      <SelectField
        label={akMT('reportModule.view.valuesOnChart')}
        value={settings.values}
        options={[
          { value: 'auto', label: akMT('reportModule.view.valuesAuto') },
          { value: 'all', label: akMT('reportModule.view.valuesAll') },
          { value: 'off', label: akMT('reportModule.view.off') },
        ]}
        onChange={(value) => onPatch({ values: value as ChartValues })}
      />

      {!isPlain && (
        <ToggleRow
          label={akMT('reportModule.view.stack100')}
          hint={
            model.stacked
              ? akMT('reportModule.view.stack100Hint')
              : akMT('reportModule.view.stackedOnly')
          }
          checked={model.stacked && settings.stack100}
          disabled={!model.stacked}
          onCheckedChange={(checked) => onPatch({ stack100: checked })}
        />
      )}

      {model.ranking && (
        <ToggleRow
          label={akMT('reportModule.view.rankNumbers')}
          hint={akMT('reportModule.view.rankNumbersHint')}
          checked={settings.ranks}
          onCheckedChange={(checked) => onPatch({ ranks: checked })}
        />
      )}

      <ToggleRow
        label={akMT('reportModule.view.legend')}
        hint={akMT('reportModule.view.legendHint')}
        checked={isLegendShown(settings, model.series.length)}
        onCheckedChange={(checked) => onPatch({ legend: checked ? 'on' : 'off' })}
      />

      {!isPlain && (
        <ToggleRow
          label={akMT('reportModule.view.goalLine')}
          hint={model.percent && akMT('reportModule.view.goalOffAt100')}
          checked={settings.goalOn && !model.percent}
          disabled={model.percent}
          onCheckedChange={(checked) => onPatch({ goalOn: checked })}
          extra={
            <input
              type="number"
              min={0}
              value={settings.goalValue}
              disabled={!settings.goalOn || model.percent}
              aria-label={akMT('reportModule.view.goalValue')}
              className={cn(FIELD_CLASS, 'w-16')}
              onChange={(event) => onPatch({ goalValue: event.target.value })}
            />
          }
        />
      )}
    </Section>
  );
}
