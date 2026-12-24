import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import type { ChartType } from '@/features/reports/utils/chart/chart-settings';

import { ChartToolbar } from './chart-toolbar';

const toolbar = (isEdited: boolean) => (
  <ChartToolbar
    type="stacked"
    options={[]}
    typeLabel="Stacked"
    isEdited={isEdited}
    onTypeChange={() => undefined}
    onCustomizeToggle={() => undefined}
  />
);

describe('ChartToolbar customised dot', () => {
  it('explains the dot with a name and a tooltip when the chart was changed', () => {
    render(toolbar(true));

    const dot = screen.getByRole('img', { name: akMT('reportModule.view.customised') });

    expect(akMT('reportModule.view.customised')).toBe('Chart customised');
    expect(dot).toHaveAttribute('title', 'Chart customised');

    expect(screen.getByRole('button', { name: /customize/i })).toHaveAttribute(
      'title',
      'Chart customised'
    );
  });

  it('shows no dot and no tooltip on an unchanged chart', () => {
    render(toolbar(false));

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /customize/i })).not.toHaveAttribute('title');
  });
});

describe('ChartToolbar type options', () => {
  it('lists every type once without React asking for a key', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const types: ChartType[] = ['stacked', 'grouped', 'line', 'area', 'pie', 'heatmap'];

    render(
      <ChartToolbar
        type="stacked"
        options={types.map((type) => ({ type, label: () => type }))}
        isEdited={false}
        onTypeChange={() => undefined}
        onCustomizeToggle={() => undefined}
      />
    );

    expect(error.mock.calls.flat().join(' ')).not.toMatch(/unique "key" prop/);

    error.mockRestore();
  });
});
