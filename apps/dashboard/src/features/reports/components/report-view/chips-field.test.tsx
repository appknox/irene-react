import { faker } from '@faker-js/faker';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { countFittingChips } from '@/features/reports/utils/report-view/chips-layout';

import { ChipsField, type ChipChoice } from './chips-field';

describe('countFittingChips', () => {
  it('keeps every chip when they fit with room to type', () => {
    expect(countFittingChips([50, 40], 200, 30)).toBe(2);
  });

  it('folds the chips that do not fit, keeping room for the +N chip', () => {
    expect(countFittingChips([50, 50, 50, 50], 190, 30)).toBe(2);
  });

  it('folds all of them when not even one fits', () => {
    expect(countFittingChips([300, 40], 100, 30)).toBe(0);
  });
});

describe('ChipsField overflow', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the chips that fit and a +N chip for the rest, with every value in its name', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(60);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(230);

    render(
      <ChipsField
        values={['a', 'b', 'c', 'd']}
        choices={null}
        label="Value"
        placeholder="Add"
        onChange={vi.fn()}
      />
    );

    expect(document.querySelectorAll('[data-test-report-filter-chip]')).toHaveLength(2);
    expect(screen.getByText('+2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'a, b, c, d' })).toBeInTheDocument();
  });
});

/** Three choices with distinct labels. */
const buildChoices = (): ChipChoice[] =>
  ['one', 'two', 'three'].map((value) => ({ value, label: `${faker.lorem.word()} ${value}` }));

/** The field over values it keeps in its own state, as a filter row does. */
function Harness({
  choices,
  initial = [],
  error,
}: Readonly<{ choices: ChipChoice[] | null; initial?: string[]; error?: boolean }>) {
  const [values, setValues] = useState(initial);

  return (
    <ChipsField
      values={values}
      choices={choices}
      label="Value"
      placeholder="Add"
      error={error}
      onChange={setValues}
    />
  );
}

const chipLabels = () =>
  [...document.querySelectorAll('[data-test-report-filter-chip]')].map((chip) => chip.textContent);

describe('ChipsField picking', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('moves through the list with the arrow keys and picks the active value with Enter', async () => {
    const choices = buildChoices();
    const [, second, third] = choices;

    render(<Harness choices={choices} />);

    await userEvent.click(screen.getByRole('combobox', { name: 'Value' }));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');

    expect(screen.getByRole('combobox', { name: 'Value' })).toHaveAttribute(
      'aria-activedescendant',
      expect.stringMatching(/-2$/)
    );

    await userEvent.keyboard('{ArrowUp}{Enter}');

    expect(chipLabels()).toEqual([second?.label]);

    expect(screen.getByRole('option', { name: third?.label })).toHaveAttribute(
      'aria-selected',
      'false'
    );
  });

  it('picks nothing with Enter once Escape has closed the list', async () => {
    render(<Harness choices={buildChoices()} />);

    await userEvent.click(screen.getByRole('combobox', { name: 'Value' }));
    await userEvent.keyboard('{Escape}{Enter}');

    expect(screen.queryByRole('listbox')).toBeNull();
    expect(chipLabels()).toEqual([]);
  });

  it('adds typed text once, trimmed, and ignores an empty Enter', async () => {
    const value = faker.lorem.word();

    render(<Harness choices={null} />);

    const box = screen.getByRole('textbox', { name: 'Value' });

    await userEvent.type(box, `  ${value}  {Enter}{Enter}`);
    await userEvent.type(box, `${value}{Enter}`);

    expect(chipLabels()).toEqual([value]);
    expect(box).toHaveValue('');
  });

  it('marks the box invalid when told the values cannot be used', () => {
    render(<Harness choices={null} initial={['x']} error />);

    expect(screen.getByRole('textbox', { name: 'Value' })).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows the chips where the browser cannot watch the field resize', () => {
    vi.stubGlobal('ResizeObserver', undefined);

    const values = [faker.lorem.word(), faker.lorem.word()];

    render(<Harness choices={null} initial={values.map((value, index) => `${value}${index}`)} />);

    expect(chipLabels()).toHaveLength(2);
  });
});
