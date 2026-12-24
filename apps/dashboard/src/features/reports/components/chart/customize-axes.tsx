import { useId } from 'react';

import { akMT } from '@irene/translations/intl';
import type { ChartSettings } from '@/features/reports/utils/chart/chart-settings';

import { Field, FieldInput, Section, ToggleRow } from './customize-controls';
import type { TabProps } from './customize-series';

interface AxisTitleProps {
  axis: string;
  placeholder: string;
  value: string | null;
  onChange: (value: string | null) => void;
}

/** An axis's title, which falls back to the column's name when emptied. */
function AxisTitle({ axis, placeholder, value, onChange }: Readonly<AxisTitleProps>) {
  const id = useId();

  return (
    <Field label={akMT('reportModule.view.axisTitleOf', { axis })} htmlFor={id}>
      <FieldInput
        id={id}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value === '' ? null : event.target.value)}
      />
    </Field>
  );
}

/** The value range: two numbers that fall back to automatic, and why when the maximum is not above the minimum. */
function _Range({
  model,
  settings,
  onPatch,
}: Readonly<Pick<TabProps, 'model' | 'settings' | 'onPatch'>>) {
  return (
    <Field
      label={akMT('reportModule.view.range')}
      hint={
        model.rangeError && (
          <span role="alert" className="text-error">
            {akMT('reportModule.view.rangeError')}
          </span>
        )
      }
    >
      <div className="flex gap-2">
        <FieldInput
          type="number"
          value={settings.min}
          placeholder={akMT('reportModule.view.rangeMin')}
          aria-label={akMT('reportModule.view.rangeMin')}
          hasError={model.rangeError}
          onChange={(event) => onPatch({ min: event.target.value })}
        />

        <FieldInput
          type="number"
          value={settings.max}
          placeholder={akMT('reportModule.view.rangeMax')}
          aria-label={akMT('reportModule.view.rangeMax')}
          hasError={model.rangeError}
          onChange={(event) => onPatch({ max: event.target.value })}
        />
      </div>
    </Field>
  );
}

const AXES: Array<{
  label: () => string;
  axis: 'showXAxis' | 'showYAxis';
  labels: 'showXLabels' | 'showYLabels';
}> = [
  { label: () => akMT('reportModule.view.categoryAxis'), axis: 'showXAxis', labels: 'showXLabels' },
  { label: () => akMT('reportModule.view.valueAxis'), axis: 'showYAxis', labels: 'showYLabels' },
];

/**
 * The Axes section: each axis's title, the value range, grid lines, a log
 * scale (off for stacked bars, whose sums it would distort), and whether each
 * axis's line and labels show.
 *
 * @param props.dataset - What the chart is drawn from, for the default titles.
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.onPatch - Changes settings.
 */
export function AxesSection({ dataset, model, settings, onPatch }: Readonly<TabProps>) {
  const patch = (key: keyof ChartSettings) => (checked: boolean) => onPatch({ [key]: checked });

  return (
    <Section title={akMT('reportModule.view.tabAxes')} summary={settings.yTitle ?? dataset.yTitle}>
      <AxisTitle
        axis={akMT('reportModule.view.categoryAxis')}
        placeholder={dataset.xTitle}
        value={settings.xTitle}
        onChange={(xTitle) => onPatch({ xTitle })}
      />

      <AxisTitle
        axis={akMT('reportModule.view.valueAxis')}
        placeholder={dataset.yTitle}
        value={settings.yTitle}
        onChange={(yTitle) => onPatch({ yTitle })}
      />

      <_Range model={model} settings={settings} onPatch={onPatch} />

      <ToggleRow
        label={akMT('reportModule.view.gridLines')}
        checked={settings.grid}
        onCheckedChange={patch('grid')}
      />

      <ToggleRow
        label={akMT('reportModule.view.logScale')}
        hint={model.stacked && akMT('reportModule.view.logScaleStacked')}
        checked={settings.log && !model.stacked}
        disabled={model.stacked}
        onCheckedChange={patch('log')}
      />

      {AXES.map(({ label, axis, labels }) => (
        <div key={axis} className="contents">
          <ToggleRow
            label={akMT('reportModule.view.axisShowAxis', { axis: label() })}
            checked={settings[axis]}
            onCheckedChange={patch(axis)}
          />

          <ToggleRow
            label={akMT('reportModule.view.axisShowLabels', { axis: label() })}
            checked={settings[labels]}
            onCheckedChange={patch(labels)}
          />
        </div>
      ))}
    </Section>
  );
}
