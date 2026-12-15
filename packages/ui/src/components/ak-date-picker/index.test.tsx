import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { AkButton } from '@irene/ui/ak-button';
import { AkDatePicker, type AkDateRange } from '@irene/ui/ak-date-picker';

const MARCH = new Date('2026-03-15T00:00:00.000Z');

const dayCell = (date: string) =>
  document.querySelector(`[data-test-ak-date-picker-day="${date}"]`) as HTMLButtonElement;

const slot = (name: string) => document.querySelector(`[data-test-ak-date-picker-${name}]`);

const month = () => slot('month') as HTMLElement;

/** The picker as a screen drives it, holding the span as it is chosen. */
function Picker({
  onSelect = vi.fn(),
  initial = { start: MARCH, end: null } as AkDateRange,
  maxDate,
  quickSelectOptions,
}: Readonly<{
  onSelect?: (range: AkDateRange) => void;
  initial?: AkDateRange;
  maxDate?: Date;
  quickSelectOptions?: string[];
}>) {
  const [selected, setSelected] = useState(initial);

  return (
    <AkDatePicker
      selected={selected}
      onSelect={(range) => {
        setSelected(range);
        onSelect(range);
      }}
      maxDate={maxDate}
      quickSelectOptions={quickSelectOptions}
    >
      <AkButton>Pick a span</AkButton>
    </AkDatePicker>
  );
}

const open = async () => {
  const user = userEvent.setup();

  render(<Picker />);
  await user.click(screen.getByRole('button', { name: 'Pick a span' }));

  return user;
};

describe('AkDatePicker', () => {
  it('draws no calendar until what opens it is pressed', () => {
    render(<Picker />);

    expect(slot('calendar')).toBeNull();
  });

  it('opens on the month the span starts in', async () => {
    await open();

    expect(month()).toHaveTextContent('March 2026');
  });

  it('opens on this month where neither end is set', async () => {
    const user = userEvent.setup();

    render(<Picker initial={{ start: null, end: null }} />);
    await user.click(screen.getByRole('button', { name: 'Pick a span' }));

    expect(month()).toHaveTextContent(dayjs().format('MMMM YYYY'));
  });

  /* March 2026 opens on a Sunday, so the weeks it fills run past its end rather than before it. */
  it('draws six whole weeks, the days outside the month included', async () => {
    await open();

    expect(document.querySelectorAll('[data-test-ak-date-picker-day]')).toHaveLength(42);
    expect(dayCell('2026-04-11')).toBeInTheDocument();
    expect(dayCell('2026-04-01')).toHaveClass('text-neutral-400');
    expect(dayCell('2026-03-31')).not.toHaveClass('text-neutral-400');
  });

  it('steps back and forward a month at a time', async () => {
    const user = await open();

    await user.click(screen.getByRole('button', { name: 'Previous month' }));

    expect(month()).toHaveTextContent('February 2026');

    await user.click(screen.getByRole('button', { name: 'Next month' }));
    await user.click(screen.getByRole('button', { name: 'Next month' }));

    expect(month()).toHaveTextContent('April 2026');
  });
});

describe('choosing a span', () => {
  it('reports the end once a day after the start is pressed', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(<Picker onSelect={onSelect} />);
    await user.click(screen.getByRole('button', { name: 'Pick a span' }));
    await user.click(dayCell('2026-03-20'));

    expect(onSelect).toHaveBeenCalledWith({
      start: MARCH,
      end: expect.any(Date),
    });

    expect(dayjs(onSelect.mock.calls[0][0].end).format('YYYY-MM-DD')).toBe('2026-03-20');
  });

  /* A day before the start is a new start, not a span running backwards. */
  it('starts again from a day pressed before the start', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(<Picker onSelect={onSelect} />);
    await user.click(screen.getByRole('button', { name: 'Pick a span' }));
    await user.click(dayCell('2026-03-02'));

    const [range] = onSelect.mock.calls[0];

    expect(dayjs(range.start).format('YYYY-MM-DD')).toBe('2026-03-02');
    expect(range.end).toBeNull();
  });

  it('starts a new span once both ends are set', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(
      <Picker
        onSelect={onSelect}
        initial={{ start: MARCH, end: new Date('2026-03-20T00:00:00.000Z') }}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Pick a span' }));
    await user.click(dayCell('2026-03-25'));

    const [range] = onSelect.mock.calls[0];

    expect(dayjs(range.start).format('YYYY-MM-DD')).toBe('2026-03-25');
    expect(range.end).toBeNull();
  });

  it('marks both ends and tints what lies between them', async () => {
    const user = userEvent.setup();

    render(<Picker initial={{ start: MARCH, end: new Date('2026-03-18T00:00:00.000Z') }} />);
    await user.click(screen.getByRole('button', { name: 'Pick a span' }));

    expect(dayCell('2026-03-15')).toHaveClass('bg-primary');
    expect(dayCell('2026-03-18')).toHaveClass('bg-primary');
    expect(dayCell('2026-03-16')).toHaveClass('bg-primary/20');
    expect(dayCell('2026-03-20')).not.toHaveClass('bg-primary/20');
  });

  it('refuses a day past the latest one allowed', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(<Picker onSelect={onSelect} maxDate={new Date('2026-03-20T00:00:00.000Z')} />);
    await user.click(screen.getByRole('button', { name: 'Pick a span' }));

    expect(dayCell('2026-03-21')).toBeDisabled();
    expect(dayCell('2026-03-20')).toBeEnabled();

    await user.click(dayCell('2026-03-21'));

    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe('the spans offered outright', () => {
  it('offers none, and no heading, where none was asked for', async () => {
    await open();

    expect(slot('quick-select-title')).toBeNull();
  });

  it('offers each span asked for, under its heading', async () => {
    const user = userEvent.setup();

    render(<Picker quickSelectOptions={['last7Days', 'last30Days']} />);
    await user.click(screen.getByRole('button', { name: 'Pick a span' }));

    expect(slot('quick-select-title')).toHaveTextContent('Quick Selection');
    expect(screen.getByRole('button', { name: 'Last 7 days' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Last 30 days' })).toBeInTheDocument();
  });

  it('reports both ends at once when one is chosen', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(<Picker onSelect={onSelect} quickSelectOptions={['last7Days']} />);
    await user.click(screen.getByRole('button', { name: 'Pick a span' }));
    await user.click(screen.getByRole('button', { name: 'Last 7 days' }));

    const [range] = onSelect.mock.calls[0];

    expect(dayjs(range.end).diff(range.start, 'day')).toBe(6);
  });
});
