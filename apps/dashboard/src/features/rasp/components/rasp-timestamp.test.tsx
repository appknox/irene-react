import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { formatRelativeTime } from '@/utils/relative-time';
import { renderWithProviders } from '@tests/render';

import { RaspTimestamp } from './rasp-timestamp';

const ISO = '2026-09-02T14:02:11Z';

describe('RaspTimestamp', () => {
  it('shows the date, how long ago it was, and the exact value on its title', () => {
    renderWithProviders(<RaspTimestamp iso={ISO} />);

    const stamp = document.querySelector('[data-test-rasp-timestamp]');

    expect(stamp).toHaveAttribute('title', ISO);
    expect(stamp).toHaveTextContent('2 Sep 2026');
    expect(screen.getByText(formatRelativeTime(ISO))).toBeInTheDocument();
  });

  it('leaves out how long ago when asked to', () => {
    renderWithProviders(<RaspTimestamp iso={ISO} withRelative={false} />);

    expect(screen.queryByText(formatRelativeTime(ISO))).not.toBeInTheDocument();
  });

  it.each([null, undefined, 'not a date'])('reads %s as a dash', (iso) => {
    renderWithProviders(<RaspTimestamp iso={iso} />);

    expect(document.querySelector('[data-test-rasp-timestamp]')).toHaveTextContent(
      akMT('rasp.common.none')
    );
  });
});
