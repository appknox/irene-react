import { screen } from '@testing-library/react';
import { expect, it, onTestFinished, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { renderWithProviders } from '@tests/render';

import { CbomRowsSkeleton } from './skeletons';

/* React says this once per page load, so another test in the same file would use it up. */
it('gives every column of a row a key of its own', () => {
  const complaints = vi.spyOn(console, 'error').mockImplementation(() => undefined);

  onTestFinished(() => complaints.mockRestore());

  renderWithProviders(<CbomRowsSkeleton />);

  expect(screen.getByRole('status', { name: akMT('loading') })).toBeInTheDocument();
  expect(complaints).not.toHaveBeenCalled();
});
