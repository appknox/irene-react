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

  it('is an error unless told otherwise', () => {
    const { container } = render(<ReportMessage title="Failed" body="Please try again" />);

    expect(container.firstChild).toHaveAttribute('data-test-report-message', 'error');
  });

  it.each(['empty', 'noResults', 'error'] as const)(
    'marks itself as the %s state, which picks the product illustration for it',
    (kind) => {
      const { container } = render(<ReportMessage kind={kind} title="Title" body="Body" />);

      expect(container.firstChild).toHaveAttribute('data-test-report-message', kind);
      expect(container.querySelector('svg')).toBeInTheDocument();
    }
  );
});
