import { faker } from '@faker-js/faker';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildChartColumns,
  buildMeasureRows,
  FINDINGS_CHART,
  renderChartView,
} from '@tests/chart-view';

import { chartTitle } from '@/features/reports/utils/chart/chart-title';

const chooseDownload = async (format: 'pngImage' | 'svgImage') => {
  await userEvent.click(
    screen.getByRole('button', { name: akMT('reportModule.view.downloadChart') })
  );

  await userEvent.click(
    await screen.findByRole('menuitem', { name: akMT(`reportModule.view.${format}`) })
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ChartDownloadMenu', () => {
  it('saves the chart as an SVG named after the report and the chart', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:chart');

    const clicked = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue(undefined);
    const reportTitle = faker.lorem.words(2);
    const columns = buildChartColumns();

    await renderChartView({
      chart: FINDINGS_CHART,
      rows: buildMeasureRows(3),
      columns,
      reportTitle,
    });

    await chooseDownload('svgImage');

    await vi.waitFor(() => expect(clicked).toHaveBeenCalled());

    const link = clicked.mock.contexts[0];

    expect(link instanceof HTMLAnchorElement ? link.download : '').toBe(
      `${reportTitle} - ${chartTitle(FINDINGS_CHART, columns)}.svg`
    );
  });

  it('says the chart could not be downloaded when its PNG cannot be drawn', async () => {
    const error = vi.spyOn(akNotify, 'error').mockReturnValue('');

    vi.stubGlobal(
      'Image',
      class {
        onerror: () => void = () => undefined;
        set src(_: string) {
          queueMicrotask(() => this.onerror());
        }
      }
    );

    await renderChartView({
      chart: FINDINGS_CHART,
      rows: buildMeasureRows(3),
      columns: buildChartColumns(),
    });

    await chooseDownload('pngImage');

    await vi.waitFor(() =>
      expect(error).toHaveBeenCalledWith(akMT('reportModule.view.chartDownloadFailed'))
    );
  });
});
