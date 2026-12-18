import { useMemo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkChart, type AkChartOption } from '@irene/ui/ak-chart';
import { getCSSVariableValue } from '@irene/ui/css-variable';
import type { ApiRaspAssistantAnswer } from '@irene/api/services/rasp';

type AssistantChart = NonNullable<ApiRaspAssistantAnswer['chart']>;

/** A line chart's height, and a bar chart's per category and around them. */
const LINE_HEIGHT = 275;
const BAR_HEIGHT_PER_CATEGORY = 34;
const BAR_HEIGHT_PADDING = 70;
const BAR_MIN_HEIGHT = 260;
const BAR_MAX_HEIGHT = 1500;

/**
 * What a series is called in the legend: the current and previous 24 hours of
 * a trend by name, any other series by its id.
 *
 * @param id - The series' id.
 * @returns The name.
 */
function seriesName(id: string) {
  if (id === 'current') {
    return akMT('rasp.assistant.answer.series.current');
  }

  return id === 'prior' ? akMT('rasp.assistant.answer.series.prior') : id;
}

/**
 * Builds the chart's option: a trend over UTC hours as lines, the current day
 * solid and the previous dashed; any other answer as horizontal bars. A value
 * that was not measured is left out rather than drawn as 0.
 *
 * @param chart - The answer's chart.
 * @returns The ECharts option.
 */
function chartOption(chart: AssistantChart): AkChartOption {
  const isLine = chart.kind === 'line';
  const current = getCSSVariableValue('--color-info', '#087edb');
  const prior = getCSSVariableValue('--color-neutral-500', '#9d9d9d');
  const muted = getCSSVariableValue('--color-foreground-muted', '#7b7b7b');
  const divider = getCSSVariableValue('--color-border', '#e9e9e9');

  const categories = isLine
    ? { type: 'category', data: chart.categories.map((hour) => hour.slice(11, 16)) }
    : { type: 'category', data: chart.categories, inverse: true };

  return {
    textStyle: { color: muted, fontFamily: 'Open Sans, sans-serif' },
    tooltip: { trigger: 'axis' },
    legend: { top: 0, textStyle: { color: muted } },
    grid: { left: 48, right: 24, top: 40, bottom: 24, containLabel: true },
    xAxis: isLine
      ? { ...categories, axisLine: { lineStyle: { color: divider } } }
      : { type: 'value' },
    yAxis: isLine ? { type: 'value', splitLine: { lineStyle: { color: divider } } } : categories,
    series: chart.series.map((series, index) => ({
      name: seriesName(series.id),
      type: chart.kind,
      showSymbol: isLine,
      color: index === 0 ? current : prior,
      lineStyle: index === 0 ? undefined : { type: 'dashed' },
      data: series.values.map((point) => (point.state === 'measured' ? point.value : null)),
    })),
  };
}

/**
 * An answer's chart, drawn from the same values its table states exactly. A
 * bar chart grows with its categories, so every family keeps a readable bar.
 *
 * @param props.chart - The answer's chart.
 */
export function RaspAssistantAnswerChart({ chart }: Readonly<{ chart: AssistantChart }>) {
  const option = useMemo(() => chartOption(chart), [chart]);

  const height =
    chart.kind === 'bar'
      ? Math.min(
          BAR_MAX_HEIGHT,
          Math.max(
            BAR_MIN_HEIGHT,
            chart.categories.length * BAR_HEIGHT_PER_CATEGORY + BAR_HEIGHT_PADDING
          )
        )
      : LINE_HEIGHT;

  return <AkChart option={option} ariaLabel={chart.title} style={{ height }} />;
}
