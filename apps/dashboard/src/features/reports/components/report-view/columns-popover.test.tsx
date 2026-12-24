import { faker } from '@faker-js/faker';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { renderWithProviders } from '@tests/render';
import type { ViewColumn } from '@/features/reports/utils/report-view/state';

import { ColumnsPopover } from './columns-popover';

/** Columns with distinct labels, every one shown unless a test pins otherwise. */
const buildColumns = (count: number, overrides: Partial<ViewColumn>[] = []): ViewColumn[] =>
  Array.from({ length: count }, (_, index) => ({
    field: `field_${index}`,
    label: `${faker.lorem.word()} ${index}`,
    type: 'string',
    selected: true,
    ...overrides[index],
  }));

/** The popover over columns it keeps in its own state, as the report view does. */
function Harness({
  initial,
  isChanged = false,
  onReset = () => undefined,
}: Readonly<{ initial: ViewColumn[]; isChanged?: boolean; onReset?: () => void }>) {
  const [columns, setColumns] = useState(initial);

  return (
    <ColumnsPopover
      columns={columns}
      isChanged={isChanged}
      onChange={setColumns}
      onReset={onReset}
    />
  );
}

const open = async (
  initial: ViewColumn[],
  options: { isChanged?: boolean; onReset?: () => void } = {}
) => {
  renderWithProviders(<Harness initial={initial} {...options} />);

  await userEvent.click(
    screen.getByRole('button', { name: new RegExp(akMT('reportModule.selectedColumns')) })
  );

  return screen.findByRole('dialog', { name: akMT('reportModule.view.selectedColumnsTitle') });
};

/** The column labels in the list, top to bottom. */
const listedLabels = (popover: HTMLElement) =>
  within(popover)
    .getAllByRole('checkbox')
    .map((box) => box.closest('label')?.textContent);

const grip = (label: string) =>
  screen.getByRole('button', { name: akMT('reportModule.view.reorderColumn', { column: label }) });

/** The item at a position, which the test built so it is there. */
const nth = <T,>(items: T[], index: number): T => {
  const item = items[index];

  if (item === undefined) {
    throw new Error(`Nothing at ${index}`);
  }

  return item;
};

const row = (column: ViewColumn) => {
  const item = document.querySelector<HTMLElement>(`[data-test-report-column="${column.field}"]`);

  if (!item) {
    throw new Error(`No row for ${column.field}`);
  }

  return item;
};

const grips = (popover: HTMLElement) => popover.querySelectorAll('[data-grip]');

const labelsOf = (columns: ViewColumn[]) => columns.map((column) => column.label);

describe('ColumnsPopover', () => {
  it('hides a column when it is unticked and shows it again when ticked', async () => {
    const columns = buildColumns(3);
    const popover = await open(columns);

    const box = within(popover).getByRole('checkbox', { name: nth(columns, 0).label });

    await userEvent.click(box);

    expect(box).not.toBeChecked();

    await userEvent.click(box);

    expect(box).toBeChecked();
  });

  it('locks the last column shown so the table always keeps one', async () => {
    const columns = buildColumns(2, [{}, { selected: false }]);
    const popover = await open(columns);

    expect(within(popover).getByRole('checkbox', { name: nth(columns, 0).label })).toBeDisabled();
    expect(within(popover).getByRole('checkbox', { name: nth(columns, 1).label })).toBeEnabled();
  });

  it('keeps a short list without a search, titled plainly', async () => {
    const popover = await open(buildColumns(3));

    expect(within(popover).queryByRole('searchbox')).toBeNull();

    expect(
      within(popover).queryByRole('button', { name: akMT('reportModule.view.showAll') })
    ).toBeNull();
  });

  it('enables Reset only once the columns differ, and Reset asks for the report columns', async () => {
    const onReset = vi.fn();
    const popover = await open(buildColumns(3), { isChanged: true, onReset });

    await userEvent.click(
      within(popover).getByRole('button', { name: akMT('reportModule.view.reset') })
    );

    expect(onReset).toHaveBeenCalledOnce();
  });

  describe('reordering', () => {
    it('moves a column up and down from its grip with the arrow keys, keeping focus on it', async () => {
      const columns = buildColumns(3);
      const [first, second, third] = labelsOf(columns);
      const secondLabel = second ?? '';
      const popover = await open(columns);

      grip(secondLabel).focus();
      await userEvent.keyboard('{ArrowUp}');

      expect(listedLabels(popover)).toEqual([second, first, third]);
      expect(grip(secondLabel)).toHaveFocus();

      await userEvent.keyboard('{ArrowDown}{ArrowDown}');

      expect(listedLabels(popover)).toEqual([first, third, second]);
    });

    it('leaves the order alone past either end and on other keys', async () => {
      const columns = buildColumns(3);
      const labels = labelsOf(columns);
      const popover = await open(columns);

      grip(nth(labels, 0)).focus();
      await userEvent.keyboard('{ArrowUp}{ArrowLeft}x');

      grip(nth(labels, 2)).focus();
      await userEvent.keyboard('{ArrowDown}');

      expect(listedLabels(popover)).toEqual(labels);
    });

    it('drops a dragged column just above the column it is dropped on', async () => {
      const columns = buildColumns(4);
      const [a, b, c, d] = [0, 1, 2, 3].map((index) => nth(columns, index));
      const popover = await open(columns);

      fireEvent.dragStart(row(a), { dataTransfer: { effectAllowed: 'none' } });
      fireEvent.dragOver(row(d));
      fireEvent.drop(row(d));

      expect(listedLabels(popover)).toEqual(labelsOf([b, c, a, d]));

      fireEvent.dragStart(row(d), { dataTransfer: { effectAllowed: 'none' } });
      fireEvent.dragOver(row(b));
      fireEvent.drop(row(b));
      fireEvent.dragEnd(row(d));

      expect(listedLabels(popover)).toEqual(labelsOf([d, b, c, a]));
    });

    it('ignores a drop that did not start from one of its columns', async () => {
      const columns = buildColumns(3);
      const popover = await open(columns);

      fireEvent.dragOver(row(nth(columns, 2)));
      fireEvent.drop(row(nth(columns, 0)));

      expect(listedLabels(popover)).toEqual(labelsOf(columns));
    });
  });

  describe('with many columns', () => {
    it('counts the shown columns in the title, and Show all ticks every column', async () => {
      const columns = buildColumns(9, [{ selected: false }, { selected: false }]);
      const popover = await open(columns);

      expect(
        within(popover).getByText(akMT('reportModule.view.columnsCount', { shown: 7, total: 9 }))
      ).toBeInTheDocument();

      const showAll = within(popover).getByRole('button', {
        name: akMT('reportModule.view.showAll'),
      });

      await userEvent.click(showAll);

      expect(within(popover).getAllByRole('checkbox', { checked: true })).toHaveLength(9);
      expect(showAll).toBeDisabled();
    });

    it('searches the labels, hiding the grips while a search is in use', async () => {
      const columns = buildColumns(10);
      const target = nth(columns, 9);
      const popover = await open(columns);

      await userEvent.type(
        within(popover).getByRole('searchbox', { name: akMT('reportModule.view.searchColumns') }),
        ` ${target.label.toUpperCase()} `
      );

      expect(listedLabels(popover)).toEqual([target.label]);
      expect(grips(popover)).toHaveLength(0);
    });

    it('says no column matches a search that finds nothing', async () => {
      const popover = await open(buildColumns(9));
      const search = 'zzqx-no-column';

      await userEvent.type(
        within(popover).getByRole('searchbox', { name: akMT('reportModule.view.searchColumns') }),
        search
      );

      expect(within(popover).queryAllByRole('checkbox')).toHaveLength(0);

      expect(
        within(popover).getByText(akMT('reportModule.view.noColumnMatches', { search }))
      ).toBeInTheDocument();
    });
  });
});
