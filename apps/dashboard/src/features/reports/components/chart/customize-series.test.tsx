import { faker } from '@faker-js/faker';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { buildChartModel } from '@/features/reports/utils/chart/chart-model';
import { DEFAULT_CHART_SETTINGS } from '@/features/reports/utils/chart/chart-settings';
import type { ChartDataset } from '@/features/reports/utils/chart/chart-dataset';

import { SeriesSection } from './customize-series';

describe('SeriesSection', () => {
  it('writes a severity with no total as none of the measure', () => {
    const measure = faker.lorem.word();

    const dataset: ChartDataset = {
      ordered: false,
      xTitle: faker.lorem.word(),
      yTitle: measure,
      noun: faker.lorem.word(),
      series: [
        {
          key: 'Critical',
          label: 'Critical',
          color: 'var(--color-severity-critical)',
          darkText: false,
          locked: true,
        },
      ],
      items: [{ label: faker.lorem.word(), sub: '', values: { Critical: 1 } }],
    };

    render(
      <SeriesSection
        dataset={dataset}
        model={buildChartModel(dataset, DEFAULT_CHART_SETTINGS)}
        settings={DEFAULT_CHART_SETTINGS}
        totals={{}}
        onPatch={() => undefined}
      />
    );

    expect(screen.getByText(`0 ${measure.toLowerCase()}`)).toBeInTheDocument();
  });
});
