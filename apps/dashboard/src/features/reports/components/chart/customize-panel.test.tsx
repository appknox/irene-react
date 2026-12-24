import { faker } from '@faker-js/faker';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import type { ApiReportRow, ApiSavedReportColumn } from '@irene/api/services/saved-report';

import {
  buildChartColumns,
  buildMeasureRows,
  buildSeverityRows,
  FINDINGS_CHART,
  MEASURES_CHART,
  renderChartView,
  SEVERITY_CHART,
  SEVERITY_NAMES,
} from '@tests/chart-view';

import { chooseOption } from '@tests/select';

const VIEW = 'reportModule.view';

const panel = () => {
  const element = document.querySelector<HTMLElement>('[data-test-customize-panel]');

  if (!element) {
    throw new Error('The Customize panel is not on the page.');
  }

  return element;
};

const section = (title: string) => {
  const element = panel().querySelector<HTMLElement>(`[data-test-customize-section="${title}"]`);

  if (!element) {
    throw new Error(`The Customize panel has no ${title} section.`);
  }

  return element;
};

/** What a section says it is set to, beside its name. */
const summaryOf = (title: string) =>
  within(section(title)).getByRole('heading', { name: title }).nextElementSibling;

const seriesRow = (key: string) => {
  const element = panel().querySelector<HTMLElement>(`[data-test-customize-series="${key}"]`);

  if (!element) {
    throw new Error(`The Series section has no row for ${key}.`);
  }

  return element;
};

const legendItem = (key: string) =>
  document.querySelector<HTMLElement>(`[data-test-chart-legend-item="${key}"]`);

const openCustomize = async (
  chart: typeof SEVERITY_CHART,
  rows: ApiReportRow[],
  columns: ApiSavedReportColumn[] = buildChartColumns()
) => {
  await renderChartView({ chart, rows, columns });
  await userEvent.click(screen.getByRole('button', { name: /^Customize/ }));

  return columns;
};

const severitySwitch = (verb: 'hideSeries' | 'showSeries', name: string) =>
  within(panel()).getByRole('switch', { name: akMT(`${VIEW}.${verb}`, { name }) });

describe('Customize Series for severities', () => {
  it('hides a severity when its row is clicked, and shows it again with its switch', async () => {
    await openCustomize(SEVERITY_CHART, buildSeverityRows(3));

    const [, high = ''] = SEVERITY_NAMES;

    await userEvent.click(seriesRow(high));

    expect(legendItem(high)).toHaveAttribute('aria-pressed', 'false');

    expect(summaryOf(akMT(`${VIEW}.tabSeries`))).toHaveTextContent(
      akMT(`${VIEW}.seriesShown`, { shown: 3, total: 4 })
    );

    await userEvent.click(severitySwitch('showSeries', high));

    expect(legendItem(high)).toHaveAttribute('aria-pressed', 'true');
    expect(severitySwitch('hideSeries', high)).toBeChecked();
  });

  it('keeps the last severity shown: its row does nothing and its switch is off limits', async () => {
    await openCustomize(SEVERITY_CHART, buildSeverityRows(3));

    const [last = '', ...others] = SEVERITY_NAMES;

    for (const name of others) {
      await userEvent.click(severitySwitch('hideSeries', name));
    }

    await userEvent.click(seriesRow(last));

    expect(legendItem(last)).toHaveAttribute('aria-pressed', 'true');
    expect(severitySwitch('hideSeries', last)).toBeDisabled();
    expect(within(panel()).getByText(akMT(`${VIEW}.oneSeriesStays`))).toBeInTheDocument();
  });

  it('shows every hidden series again with Show all', async () => {
    await openCustomize(SEVERITY_CHART, buildSeverityRows(3));

    const [critical = '', , medium = ''] = SEVERITY_NAMES;

    await userEvent.click(seriesRow(critical));
    await userEvent.click(seriesRow(medium));
    await userEvent.click(within(panel()).getByRole('button', { name: akMT(`${VIEW}.showAll`) }));

    SEVERITY_NAMES.forEach((name) =>
      expect(legendItem(name)).toHaveAttribute('aria-pressed', 'true')
    );

    expect(
      within(panel()).queryByRole('button', { name: akMT(`${VIEW}.showAll`) })
    ).not.toBeInTheDocument();
  });
});

describe('Customize Series for measures', () => {
  it('renames a series, and the legend calls it by the new name', async () => {
    const columns = await openCustomize(MEASURES_CHART, buildMeasureRows(3));
    const label = columns.find((column) => column.field === 'fixed')?.label ?? '';
    const name = faker.lorem.word();

    const field = within(panel()).getByRole('textbox', {
      name: akMT(`${VIEW}.seriesName`, { name: label }),
    });

    await userEvent.clear(field);
    await userEvent.type(field, name);

    expect(legendItem('fixed')).toHaveTextContent(name);
  });

  it('recolours a series with the hex colour typed in its picker', async () => {
    const columns = await openCustomize(MEASURES_CHART, buildMeasureRows(3));
    const label = columns.find((column) => column.field === 'findings')?.label ?? '';

    const swatch = within(panel()).getByRole('button', {
      name: akMT(`${VIEW}.seriesColor`, { name: label }),
    });

    await userEvent.click(swatch);

    const hex = screen.getByRole('textbox', { name: akMT(`${VIEW}.colorHex`) });

    await userEvent.clear(hex);
    await userEvent.type(hex, '#123456');

    expect(swatch).toHaveStyle({ background: '#123456' });
  });

  it('fades the swatch of a hidden series', async () => {
    const columns = await openCustomize(MEASURES_CHART, buildMeasureRows(3));
    const label = columns.find((column) => column.field === 'fixed')?.label ?? '';

    await userEvent.click(
      within(panel()).getByRole('switch', { name: akMT(`${VIEW}.hideSeries`, { name: label }) })
    );

    expect(
      within(panel()).getByRole('button', { name: akMT(`${VIEW}.seriesColor`, { name: label }) })
    ).toHaveStyle({ opacity: '0.4' });
  });
});

describe('Customize Data', () => {
  it('sorts by the largest total and shows every category when asked to', async () => {
    const rows = buildMeasureRows(14);

    await openCustomize(FINDINGS_CHART, rows);

    expect(document.querySelector('[data-test-chart-subtitle]')).toBeInTheDocument();

    const data = within(section(akMT(`${VIEW}.sectionData`)));

    await chooseOption(
      data.getByRole('combobox', { name: akMT(`${VIEW}.chartSortBy`) }),
      akMT(`${VIEW}.sortLargest`)
    );

    await chooseOption(
      data.getByRole('combobox', { name: akMT(`${VIEW}.chartShow`) }),
      akMT(`${VIEW}.all`)
    );

    expect(data.getByRole('combobox', { name: akMT(`${VIEW}.chartSortBy`) })).toHaveTextContent(
      akMT(`${VIEW}.sortLargest`)
    );

    expect(document.querySelector('[data-test-chart-subtitle]')).not.toBeInTheDocument();
  });
});

describe('Customize Display', () => {
  const display = () => akMT(`${VIEW}.tabDisplay`);

  it('says Off when no values, legend or goal line are drawn', async () => {
    await openCustomize(MEASURES_CHART, buildMeasureRows(3));

    const controls = within(section(display()));

    await chooseOption(
      controls.getByRole('combobox', { name: akMT(`${VIEW}.valuesOnChart`) }),
      akMT(`${VIEW}.off`)
    );

    await userEvent.click(controls.getByRole('switch', { name: akMT(`${VIEW}.legend`) }));

    expect(summaryOf(display())).toHaveTextContent(akMT(`${VIEW}.off`));
    expect(document.querySelector('[data-test-chart-legend]')).not.toBeInTheDocument();
  });

  it('stacks to 100%, and turns the goal line off while it does', async () => {
    await openCustomize(SEVERITY_CHART, buildSeverityRows(3));

    const controls = within(section(display()));

    await userEvent.click(controls.getByRole('switch', { name: akMT(`${VIEW}.goalLine`) }));
    await userEvent.click(controls.getByRole('switch', { name: akMT(`${VIEW}.stack100`) }));

    expect(summaryOf(display())).toHaveTextContent('100%');
    expect(summaryOf(display())).not.toHaveTextContent(akMT(`${VIEW}.goalLine`));
    expect(controls.getByRole('switch', { name: akMT(`${VIEW}.goalLine`) })).toBeDisabled();
    expect(controls.getByText(akMT(`${VIEW}.goalOffAt100`))).toBeInTheDocument();
    expect(controls.getByRole('spinbutton', { name: akMT(`${VIEW}.goalValue`) })).toBeDisabled();
  });

  it('draws a goal line at the value typed', async () => {
    await openCustomize(SEVERITY_CHART, buildSeverityRows(3));

    const controls = within(section(display()));
    const goal = faker.number.int({ min: 1, max: 99 });
    const value = controls.getByRole('spinbutton', { name: akMT(`${VIEW}.goalValue`) });

    expect(value).toBeDisabled();

    await userEvent.click(controls.getByRole('switch', { name: akMT(`${VIEW}.goalLine`) }));
    await userEvent.clear(value);
    await userEvent.type(value, String(goal));

    expect(value).toHaveValue(goal);
    expect(summaryOf(display())).toHaveTextContent(akMT(`${VIEW}.goalLine`));
  });

  it('writes every value on the chart when asked to', async () => {
    await openCustomize(SEVERITY_CHART, buildSeverityRows(3));

    const values = within(section(display())).getByRole('combobox', {
      name: akMT(`${VIEW}.valuesOnChart`),
    });

    await chooseOption(values, akMT(`${VIEW}.valuesAll`));

    expect(values).toHaveTextContent(akMT(`${VIEW}.valuesAll`));
  });

  it('numbers a ranking, and stops when rank numbers are turned off', async () => {
    await openCustomize(FINDINGS_CHART, buildMeasureRows(9));

    const ranks = within(section(display())).getByRole('switch', {
      name: akMT(`${VIEW}.rankNumbers`),
    });

    expect(summaryOf(display())).toHaveTextContent(akMT(`${VIEW}.rankNumbers`));

    await userEvent.click(ranks);

    expect(ranks).not.toBeChecked();
    expect(summaryOf(display())).not.toHaveTextContent(akMT(`${VIEW}.rankNumbers`));
  });
});

describe('Customize Axes', () => {
  const axes = () => akMT(`${VIEW}.tabAxes`);

  const titleField = (axis: 'categoryAxis' | 'valueAxis') =>
    within(section(axes())).getByRole('textbox', {
      name: akMT(`${VIEW}.axisTitleOf`, { axis: akMT(`${VIEW}.${axis}`) }),
    });

  it('titles each axis, and falls back to the column name when a title is emptied', async () => {
    const columns = await openCustomize(FINDINGS_CHART, buildMeasureRows(3));
    const measure = columns.find((column) => column.field === 'findings')?.label ?? '';
    const title = faker.lorem.word();

    await userEvent.type(titleField('valueAxis'), title);

    expect(summaryOf(axes())).toHaveTextContent(title);

    await userEvent.clear(titleField('valueAxis'));

    expect(summaryOf(axes())).toHaveTextContent(measure);

    await userEvent.type(titleField('categoryAxis'), title);

    expect(titleField('categoryAxis')).toHaveValue(title);
  });

  it('says when the maximum of the range is not above the minimum', async () => {
    await openCustomize(FINDINGS_CHART, buildMeasureRows(3));

    const controls = within(section(axes()));
    const min = controls.getByRole('spinbutton', { name: akMT(`${VIEW}.rangeMin`) });
    const max = controls.getByRole('spinbutton', { name: akMT(`${VIEW}.rangeMax`) });

    await userEvent.type(min, '10');
    await userEvent.type(max, '5');

    expect(controls.getByRole('alert')).toHaveTextContent(akMT(`${VIEW}.rangeError`));
    expect(min).toHaveAttribute('aria-invalid', 'true');
    expect(max).toHaveAttribute('aria-invalid', 'true');
  });

  it('turns on a log scale for grouped bars, and hides the grid lines and axes', async () => {
    await openCustomize(MEASURES_CHART, buildMeasureRows(3));

    await userEvent.click(
      screen.getByRole('button', { name: akMT(`${VIEW}.chartGrouped`), pressed: false })
    );

    const controls = within(section(axes()));
    const log = controls.getByRole('switch', { name: akMT(`${VIEW}.logScale`) });

    await userEvent.click(log);

    expect(log).toBeChecked();

    const grid = controls.getByRole('switch', { name: akMT(`${VIEW}.gridLines`) });

    await userEvent.click(grid);

    expect(grid).not.toBeChecked();

    const valueLine = controls.getByRole('switch', {
      name: akMT(`${VIEW}.axisShowAxis`, { axis: akMT(`${VIEW}.valueAxis`) }),
    });

    await userEvent.click(valueLine);

    expect(valueLine).not.toBeChecked();
  });
});

describe('Customize Numbers', () => {
  const numbers = () => akMT(`${VIEW}.tabNumbers`);

  it('writes its sample number in the chosen format, decimals, prefix and suffix', async () => {
    await openCustomize(FINDINGS_CHART, buildMeasureRows(3));

    const controls = within(section(numbers()));
    const prefix = faker.string.alpha(2);
    const suffix = faker.string.alpha(3);

    await chooseOption(
      controls.getByRole('combobox', { name: akMT(`${VIEW}.numberFormat`) }),
      '1234'
    );

    await chooseOption(
      controls.getByRole('combobox', { name: akMT(`${VIEW}.decimalPlaces`) }),
      '2'
    );

    await userEvent.type(controls.getByRole('textbox', { name: akMT(`${VIEW}.prefix`) }), prefix);
    await userEvent.type(controls.getByRole('textbox', { name: akMT(`${VIEW}.suffix`) }), suffix);

    expect(summaryOf(numbers())).toHaveTextContent(`${prefix}1234.00${suffix}`);
  });

  it('multiplies by what is typed, and by 1 once the field is emptied', async () => {
    await openCustomize(FINDINGS_CHART, buildMeasureRows(3));

    const multiply = within(section(numbers())).getByRole('spinbutton', {
      name: akMT(`${VIEW}.multiplyBy`),
    });

    await userEvent.type(multiply, '0');

    expect(multiply).toHaveValue(10);

    await userEvent.clear(multiply);

    expect(multiply).toHaveValue(1);
  });
});

describe('Customize panel drawer', () => {
  const isOpen = () =>
    screen.getByRole('button', { name: /^Customize/ }).getAttribute('aria-pressed') === 'true';

  it('opens as a drawer named by its heading, its close control taking focus', async () => {
    await openCustomize(FINDINGS_CHART, buildMeasureRows(3));

    const drawer = screen.getByRole('dialog', { name: akMT(`${VIEW}.customizeChartPanel`) });

    expect(drawer).toHaveClass('font-sans', 'text-foreground');

    expect(
      within(drawer).getByRole('button', { name: akMT(`${VIEW}.closeCustomize`) })
    ).toHaveFocus();
  });

  it('stays open while the chart behind it is used, with no backdrop over it', async () => {
    await openCustomize(MEASURES_CHART, buildMeasureRows(3));

    expect(document.querySelector('[data-slot="drawer-overlay"]')).not.toBeInTheDocument();

    const types = screen.getByRole('group', { name: akMT(`${VIEW}.chartType`) });
    const [other] = within(types).getAllByRole('button', { pressed: false });

    await userEvent.click(other ?? types);

    expect(other).toHaveAttribute('aria-pressed', 'true');

    expect(isOpen()).toBe(true);
    expect(panel()).toBeInTheDocument();
  });

  it('closes on Escape and from its close control', async () => {
    await openCustomize(FINDINGS_CHART, buildMeasureRows(3));
    await userEvent.keyboard('{Escape}');

    expect(isOpen()).toBe(false);
    expect(document.querySelector('[data-test-customize-panel]')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^Customize/ }));
    await userEvent.click(screen.getByRole('button', { name: akMT(`${VIEW}.closeCustomize`) }));

    expect(isOpen()).toBe(false);
  });
});

describe('Customize panel keys', () => {
  it('stays open on keys other than Escape', async () => {
    await openCustomize(FINDINGS_CHART, buildMeasureRows(3));

    within(panel())
      .getByRole('button', { name: akMT(`${VIEW}.closeCustomize`) })
      .focus();

    await userEvent.keyboard('a');

    expect(screen.getByRole('button', { name: /^Customize/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });
});
