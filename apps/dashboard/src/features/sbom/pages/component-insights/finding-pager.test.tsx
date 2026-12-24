import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { positionBox } from '@tests/sbom-component-insights';
import { query } from '@tests/sbom-scan-details';

import { SbomFindingPager } from './finding-pager';

/** The pager over some vulnerabilities, moving as its host moves it. */
function openPager({ total, start = 1 }: { total: number; start?: number }) {
  const moved = vi.fn<(position: number) => void>();

  function Host() {
    const [position, setPosition] = useState(start);

    return (
      <SbomFindingPager
        position={position}
        total={total}
        onPositionChange={(next) => {
          moved(next);
          setPosition(next);
        }}
      />
    );
  }

  render(<Host />);

  return { moved, user: userEvent.setup() };
}

const previous = () => screen.getByRole('button', { name: 'Previous' });
const next = () => screen.getByRole('button', { name: 'Next' });

/**
 * Types into the box and leaves it. Not `userEvent`, which rewrites the `02` it
 * finds in a number box on blur as `2`; a browser leaves it.
 */
function typeAndLeave(box: HTMLInputElement, value: string) {
  fireEvent.change(box, { target: { value } });
  fireEvent.blur(box);
}

describe('SbomFindingPager', () => {
  it('shows the position and the total in two digits, beside what is paged', async () => {
    openPager({ total: 7, start: 3 });

    expect(await positionBox()).toHaveValue(3);
    expect((await positionBox()).value).toBe('03');
    expect(await positionBox()).toHaveAccessibleName('Finding Position');
    expect(query('sbom-finding-pager-total')).toHaveTextContent('of 07');
    expect(query('sbom-finding-pager')).toHaveTextContent('Vulnerability');
  });

  it('steps with previous and next, neither of which goes past an end', async () => {
    const { user, moved } = openPager({ total: 2 });

    expect(previous()).toHaveAttribute('aria-disabled', 'true');
    await user.click(previous());
    expect(moved).not.toHaveBeenCalled();

    await user.click(next());
    expect(moved).toHaveBeenLastCalledWith(2);
    expect(next()).toHaveAttribute('aria-disabled', 'true');

    await user.click(next());
    expect(moved).toHaveBeenCalledTimes(1);

    await user.click(previous());
    expect(moved).toHaveBeenLastCalledWith(1);
  });

  it('keeps focus on a button that reaches the end', async () => {
    const { user } = openPager({ total: 2 });

    next().focus();
    await user.keyboard('{Enter}');

    expect((await positionBox()).value).toBe('02');
    expect(next()).toHaveFocus();
    expect(next()).toBeEnabled();
  });

  it('keeps what is typed until Enter, which moves there and leaves the box focused', async () => {
    const { user, moved } = openPager({ total: 20 });
    const box = await positionBox();

    await user.clear(box);
    await user.type(box, '12');
    expect(box.value).toBe('12');
    expect(moved).not.toHaveBeenCalled();

    await user.keyboard('{Enter}');
    expect(moved.mock.calls).toEqual([[12]]);
    expect(box).toHaveFocus();

    await user.tab();
    expect(moved).toHaveBeenCalledTimes(1);
  });

  it('shows the place in two digits again once Enter commits it', async () => {
    openPager({ total: 9 });

    const box = await positionBox();

    fireEvent.change(box, { target: { value: '2' } });
    fireEvent.keyDown(box, { key: 'Enter' });

    expect(box.value).toBe('02');
  });

  it('keeps a typed place when another vulnerability is opened from outside, then goes there', async () => {
    const moved = vi.fn<(position: number) => void>();

    const { rerender } = render(
      <SbomFindingPager position={1} total={9} onPositionChange={moved} />
    );

    const box = await positionBox();

    fireEvent.change(box, { target: { value: '7' } });
    rerender(<SbomFindingPager position={4} total={9} onPositionChange={moved} />);
    expect(box.value).toBe('7');
    expect(moved).not.toHaveBeenCalled();

    fireEvent.blur(box);
    expect(moved.mock.calls).toEqual([[7]]);

    /* Nothing is left of the draft, so the box follows the open vulnerability again. */
    rerender(<SbomFindingPager position={5} total={9} onPositionChange={moved} />);
    expect(box.value).toBe('05');
  });

  it.each([
    ['above the total', '99', 5],
    ['below one', '-4', 1],
    ['of zero', '0', 1],
    ['within', '3', 3],
  ])('moves on blur to the nearest vulnerability for a position %s', async (_, typed, position) => {
    const { moved } = openPager({ total: 5, start: 2 });
    const box = await positionBox();

    typeAndLeave(box, typed);

    expect(moved.mock.calls).toEqual([[position]]);
    expect(box.value).toBe(`0${position}`);
  });

  it.each([
    ['nothing', ''],
    ['a fraction', '1.5'],
  ])('shows the real position again after %s', async (_, typed) => {
    const { moved } = openPager({ total: 5, start: 2 });
    const box = await positionBox();

    typeAndLeave(box, typed);

    expect(moved).not.toHaveBeenCalled();
    expect(box.value).toBe('02');
  });
});
