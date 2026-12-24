import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithRouterContext } from '@tests/render';

import { ReportBodySkeleton, ReportPageSkeleton } from './report-skeleton';

describe('ReportPageSkeleton', () => {
  it('lays out the header, toolbar, table and pagination as placeholders in the real frames', async () => {
    const { container } = renderWithRouterContext(<ReportPageSkeleton />);

    const header = await screen.findByRole('banner');

    expect(header).toHaveAttribute('data-test-report-header');
    expect(header.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(7);

    const body = container.querySelector('[data-test-report-loading]') as HTMLElement;

    expect(body.querySelectorAll('thead th')).toHaveLength(5);
    expect(body.querySelectorAll('tbody tr')).toHaveLength(10);
    expect(body.querySelector('[data-test-report-pagination-skeleton]')).toBeInTheDocument();
    expect(within(body).queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the saved reports crumb for a saved report', async () => {
    renderWithRouterContext(
      <ReportPageSkeleton
        parent={{ label: 'Saved reports', to: '/dashboard/reports/saved' }}
        testId="data-test-saved-report-loading"
      />
    );

    expect(await screen.findByRole('link', { name: 'Saved reports' })).toBeInTheDocument();
    expect(document.querySelector('[data-test-saved-report-loading]')).toBeInTheDocument();
  });
});

describe('ReportBodySkeleton', () => {
  it('has the toolbar placeholders and the table', () => {
    const { container } = renderWithRouterContext(<ReportBodySkeleton />);

    expect(
      container.querySelectorAll('section > div:first-child [data-slot="skeleton"]')
    ).toHaveLength(3);

    expect(container.querySelector('[data-test-report-table-skeleton]')).toBeInTheDocument();
  });
});
