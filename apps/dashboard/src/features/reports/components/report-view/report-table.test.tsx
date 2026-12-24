import { faker } from '@faker-js/faker';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';

import { renderWithProviders } from '@tests/render';

import { ReportTable } from './report-table';

/* More columns than fit, so the table would scroll sideways. */
const WIDE_COLUMNS = Array.from({ length: 10 }, (_, index) => ({
  field: `field_${index}`,
  label: `Column ${index}`,
  type: 'string',
  selected: true,
}));

const renderTable = (props: { rows?: Record<string, string>[]; isFiltered?: boolean } = {}) => {
  const onClearFilters = vi.fn();
  const rows = props.rows ?? [];

  const view = renderWithProviders(
    <ReportTable
      title="Apps uploaded today"
      columns={WIDE_COLUMNS}
      rows={rows}
      count={rows.length}
      limit={10}
      offset={0}
      isLoading={false}
      isFiltered={props.isFiltered ?? false}
      sort={null}
      onSort={vi.fn()}
      onClearFilters={onClearFilters}
      onPage={vi.fn()}
    />
  );

  return { ...view, onClearFilters };
};

describe('ReportTable', () => {
  it('shows the empty message in place of the table, so a wide report does not scroll sideways', () => {
    const { container } = renderTable();

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(container.querySelector('.overflow-x-auto')).not.toBeInTheDocument();
    expect(container.querySelector('[data-test-report-empty]')).toBeInTheDocument();

    expect(container.querySelector('[data-test-report-message]')).toHaveAttribute(
      'data-test-report-message',
      'empty'
    );
  });

  it('marks it as no results and offers to clear the filters when filters hide every row', async () => {
    const { container, onClearFilters } = renderTable({ isFiltered: true });

    expect(container.querySelector('[data-test-report-message]')).toHaveAttribute(
      'data-test-report-message',
      'noResults'
    );

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.view.clearFilters') })
    );

    expect(onClearFilters).toHaveBeenCalled();
  });

  it('draws the rows in a table that scrolls sideways once it has them', () => {
    const { container } = renderTable({ rows: [{ field_0: 'com.demo.banking' }] });

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(container.querySelector('.overflow-x-auto')).toBeInTheDocument();
    expect(screen.getByText('com.demo.banking')).toBeInTheDocument();
  });

  describe('cells', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    const firstButton = (name: string) => {
      const [button] = screen.getAllByRole('button', { name });

      if (!button) {
        throw new Error(`No ${name} button`);
      }

      return button;
    };

    const renderCells = (rows: Record<string, string | null>[]) =>
      renderWithProviders(
        <ReportTable
          title={faker.lorem.words(3)}
          columns={[
            { field: 'scanned', label: 'Scanned', type: 'datetime', selected: true },
            { field: 'note', label: 'Note', type: 'string', selected: true },
          ]}
          rows={rows}
          count={rows.length}
          limit={10}
          offset={0}
          isLoading={false}
          isFiltered={false}
          sort={null}
          onSort={vi.fn()}
          onClearFilters={vi.fn()}
          onPage={vi.fn()}
        />
      );

    it('writes a date with its month named, and leaves an empty date blank', () => {
      const scanned = faker.date.past().toISOString();

      renderCells([
        { scanned, note: faker.lorem.word() },
        { scanned: null, note: faker.lorem.word() },
      ]);

      const [, first, second] = screen.getAllByRole('row');

      expect(first).toHaveTextContent(formatDateTime(scanned, 'mediumDate'));
      expect(second?.querySelector('td')).toHaveTextContent('');
    });

    it('cuts a value longer than six lines with More details, and Less details cuts it again', async () => {
      vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(400);
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(120);

      renderCells([{ scanned: null, note: faker.lorem.paragraphs(4) }]);

      const more = firstButton(akMT('moreDetails'));

      expect(more).toHaveAttribute('aria-expanded', 'false');

      await userEvent.click(more);

      const less = firstButton(akMT('lessDetails'));

      expect(less).toHaveAttribute('aria-expanded', 'true');

      await userEvent.click(less);

      expect(screen.queryAllByRole('button', { name: akMT('lessDetails') })).toHaveLength(0);
    });
  });
});
