import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import type { ApiReportFilterField } from '@irene/api/services/report';

import { renderWithProviders } from '@tests/render';
import { chooseOption, optionLabels } from '@tests/select';

import { FiltersPopover } from './filters-popover';

const FIELDS: ApiReportFilterField[] = [
  { field: 'platform', label: 'Platform', type: 'string', is_nullable: false },
  { field: 'findings', label: 'Findings', type: 'integer', is_nullable: false },
  { field: 'scanned', label: 'Scanned', type: 'datetime', is_nullable: true },
];

const open = async () => {
  const onApply = vi.fn();

  renderWithProviders(
    <FiltersPopover fields={FIELDS} filters={[]} rowCount={10} onApply={onApply} />
  );

  await userEvent.click(
    screen.getByRole('button', { name: new RegExp(akMT('reportModule.advancedFilter')) })
  );

  return onApply;
};

const operatorSelect = (position: number) =>
  screen.getByRole('combobox', { name: akMT('reportModule.view.conditionOperator', { position }) });

/** What each comparison is called in its select. */
const OPERATOR_NAMES = {
  eq: () => akMT('reportModule.advancedFilters.equalTo'),
  in: () => akMT('reportModule.advancedFilters.anyOf'),
  not_in: () => akMT('reportModule.advancedFilters.noneOf'),
  range: () => akMT('reportModule.advancedFilters.range'),
};

const pickOperator = (position: number, operator: keyof typeof OPERATOR_NAMES) =>
  chooseOption(operatorSelect(position), OPERATOR_NAMES[operator]());

describe('FiltersPopover operators', () => {
  it('offers the text operators on a text column and the range on a date column', async () => {
    await open();

    expect(await optionLabels(operatorSelect(1))).toEqual([
      akMT('reportModule.advancedFilters.equalTo'),
      akMT('reportModule.advancedFilters.notEqualTo'),
      akMT('reportModule.advancedFilters.anyOf'),
      akMT('reportModule.advancedFilters.noneOf'),
      akMT('reportModule.advancedFilters.exists'),
      akMT('reportModule.advancedFilters.contains'),
      akMT('reportModule.advancedFilters.containsCaseInsensitive'),
      akMT('reportModule.advancedFilters.startsWith'),
      akMT('reportModule.advancedFilters.endsWith'),
    ]);

    await chooseOption(
      screen.getByRole('combobox', {
        name: akMT('reportModule.view.conditionColumn', { position: 1 }),
      }),
      'Scanned'
    );

    expect(await optionLabels(operatorSelect(1))).toContain(
      akMT('reportModule.advancedFilters.range')
    );

    expect(await optionLabels(operatorSelect(1))).toContain(
      akMT('reportModule.advancedFilters.doesNotExist')
    );

    await pickOperator(1, 'range');

    expect(screen.getByLabelText(/From/)).toBeInTheDocument();
    expect(screen.getByLabelText(/To$/)).toBeInTheDocument();
  });

  it('takes several values for any of, as removable chips', async () => {
    const onApply = await open();

    await pickOperator(1, 'in');

    const box = screen.getByRole('textbox', {
      name: akMT('reportModule.view.conditionValue', { position: 1 }),
    });

    await userEvent.type(box, 'Android{Enter}iOS{Enter}');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.view.applyFilters') })
    );

    expect(onApply).toHaveBeenCalledWith([
      { field: 'platform', operator: 'in', value: ['Android', 'iOS'] },
    ]);
  });

  it('joins two conditions with OR and applies them as one list with the join', async () => {
    const onApply = await open();

    await userEvent.type(
      screen.getByRole('textbox', {
        name: akMT('reportModule.view.conditionValue', { position: 1 }),
      }),
      'Android'
    );

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.advancedFilters.addNewCondition') })
    );

    const join = screen.getByRole('combobox', {
      name: akMT('reportModule.view.conditionJoin', { position: 2 }),
    });

    expect(await optionLabels(join)).toEqual(['AND', 'OR', 'NOT']);

    await chooseOption(join, 'OR');

    await userEvent.type(
      screen.getByRole('textbox', {
        name: akMT('reportModule.view.conditionValue', { position: 2 }),
      }),
      '5'
    );

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.view.applyFilters') })
    );

    expect(onApply).toHaveBeenCalledWith([
      { field: 'platform', operator: 'eq', value: 'Android' },
      { field: 'findings', operator: 'eq', value: 5, join: 'or' },
    ]);
  });

  describe('on a column with fixed values', () => {
    const CHOICE_FIELDS: ApiReportFilterField[] = [
      {
        field: 'os',
        label: 'OS',
        type: 'string',
        is_nullable: false,
        choices: [
          { value: 'android', label: 'Android' },
          { value: 'ios', label: 'iOS' },
        ],
      },
    ];

    const openChoices = async () => {
      const onApply = vi.fn();

      renderWithProviders(
        <FiltersPopover fields={CHOICE_FIELDS} filters={[]} rowCount={1} onApply={onApply} />
      );

      await userEvent.click(
        screen.getByRole('button', { name: new RegExp(akMT('reportModule.advancedFilter')) })
      );

      return onApply;
    };

    const valueName = akMT('reportModule.view.conditionValue', { position: 1 });

    it('keeps the picked values as chips inside the multi-select for any of', async () => {
      const onApply = await openChoices();

      await pickOperator(1, 'in');
      await userEvent.click(screen.getByRole('combobox', { name: valueName }));
      await userEvent.click(screen.getByRole('option', { name: 'Android' }));

      /* A picked value stays in the list, ticked, so it can be toggled off there. */
      expect(screen.getByRole('option', { name: 'Android' })).toHaveAttribute(
        'aria-selected',
        'true'
      );

      await userEvent.click(screen.getByRole('option', { name: 'iOS' }));

      const chips = document.querySelectorAll('[data-test-report-filter-chip]');
      const box = screen.getByRole('combobox', { name: valueName }).parentElement;

      expect(chips).toHaveLength(2);
      expect([...chips].every((chip) => box?.contains(chip))).toBe(true);

      await userEvent.click(screen.getByRole('button', { name: 'Remove Android' }));

      await userEvent.click(
        screen.getByRole('button', { name: akMT('reportModule.view.applyFilters') })
      );

      expect(onApply).toHaveBeenCalledWith([{ field: 'os', operator: 'in', value: ['ios'] }]);
    });

    it('picks with the keyboard and removes the last chip with Backspace', async () => {
      await openChoices();

      await pickOperator(1, 'not_in');
      await userEvent.click(screen.getByRole('combobox', { name: valueName }));
      await userEvent.keyboard('{Enter}');

      expect(document.querySelectorAll('[data-test-report-filter-chip]')).toHaveLength(1);

      await userEvent.keyboard('{Enter}');

      expect(document.querySelectorAll('[data-test-report-filter-chip]')).toHaveLength(0);

      await userEvent.keyboard('{ArrowDown} ');

      expect(document.querySelectorAll('[data-test-report-filter-chip]')).toHaveLength(1);

      await userEvent.keyboard('{Backspace}');

      expect(document.querySelectorAll('[data-test-report-filter-chip]')).toHaveLength(0);
    });

    it('toggles a value off by clicking it again in the list', async () => {
      const onApply = await openChoices();

      await pickOperator(1, 'in');
      await userEvent.click(screen.getByRole('combobox', { name: valueName }));
      await userEvent.click(screen.getByRole('option', { name: 'iOS' }));
      await userEvent.click(screen.getByRole('option', { name: 'iOS' }));

      expect(document.querySelectorAll('[data-test-report-filter-chip]')).toHaveLength(0);

      await userEvent.click(screen.getByRole('option', { name: 'Android' }));

      await userEvent.click(
        screen.getByRole('button', { name: akMT('reportModule.view.applyFilters') })
      );

      expect(onApply).toHaveBeenCalledWith([{ field: 'os', operator: 'in', value: ['android'] }]);
    });

    it('closes only the list on Escape', async () => {
      await openChoices();

      await pickOperator(1, 'in');
      await userEvent.click(screen.getByRole('combobox', { name: valueName }));

      expect(screen.getByRole('listbox')).toBeInTheDocument();

      await userEvent.keyboard('{Escape}');

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: valueName })).toBeInTheDocument();
    });

    it('shows one plain value and no chips after going back from any of to equal to', async () => {
      const onApply = await openChoices();

      await pickOperator(1, 'in');
      await userEvent.click(screen.getByRole('combobox', { name: valueName }));
      await userEvent.click(screen.getByRole('option', { name: 'iOS' }));
      await pickOperator(1, 'eq');

      expect(document.querySelectorAll('[data-test-report-filter-chip]')).toHaveLength(0);
      expect(screen.getByRole('combobox', { name: valueName })).toHaveTextContent('iOS');

      await userEvent.click(
        screen.getByRole('button', { name: akMT('reportModule.view.applyFilters') })
      );

      expect(onApply).toHaveBeenCalledWith([{ field: 'os', operator: 'eq', value: 'ios' }]);
    });
  });
});
