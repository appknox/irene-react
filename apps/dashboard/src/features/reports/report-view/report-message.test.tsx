import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ReportMessage } from './report-message';

describe('ReportMessage', () => {
  it('draws the illustration, an h5 heading and the text, as irene draws its report error screen', () => {
    const { container } = render(
      <ReportMessage title="Failed to preview report" body="Please try again" />
    );

    expect(container.querySelector('svg')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Failed to preview report' })).toBeInTheDocument();
    expect(screen.getByText('Please try again')).toBeInTheDocument();
    expect(container.firstChild).toHaveClass('h-125');
  });

  it('sizes to its content inline, and holds what goes under the text', () => {
    const { container } = render(
      <ReportMessage size="inline" title="No Results Found" body="Nothing" testId="data-test-x">
        <button type="button">Retry</button>
      </ReportMessage>
    );

    expect(container.firstChild).not.toHaveClass('h-125');
    expect(container.firstChild).toHaveAttribute('data-test-x');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
