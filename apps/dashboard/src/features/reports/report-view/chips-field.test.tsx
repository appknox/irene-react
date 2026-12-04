import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ChipsField } from './chips-field';
import { countFittingChips } from './chips-layout';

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
    expect(screen.getByRole('note', { name: 'a, b, c, d' })).toBeInTheDocument();
  });
});
