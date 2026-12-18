import { faker } from '@faker-js/faker';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { renderWithProviders } from '@tests/render';

import { RaspEmptyState, RaspErrorState, RaspLoadingState } from './rasp-states';

describe('RaspLoadingState', () => {
  it('announces what is loading behind its placeholders', () => {
    renderWithProviders(<RaspLoadingState label="Loading build" rows={2} />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading build');
    expect(document.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(2);
  });

  it('says loading when it is not told what', () => {
    renderWithProviders(<RaspLoadingState />);

    expect(screen.getByRole('status')).toHaveTextContent(akMT('rasp.common.loading'));
  });
});

describe('RaspEmptyState', () => {
  it('says the panel is empty and why', () => {
    const title = faker.lorem.words(3);
    const hint = faker.lorem.sentence();

    renderWithProviders(
      <RaspEmptyState title={title} hint={hint} action={<button type="button">Add</button>} />
    );

    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(screen.getByText(hint)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });
});

describe('RaspErrorState', () => {
  it("quotes rasp-api's status, reason and sentence verbatim", () => {
    const detail = faker.lorem.sentence();

    const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 403,
      statusText: '',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { reason: 'scope_missing', detail },
    });

    renderWithProviders(<RaspErrorState error={error} />);

    expect(screen.getByRole('alert')).toHaveTextContent(akMT('rasp.common.refused'));

    expect(document.querySelector('[data-test-rasp-error-state-refusal]')).toHaveTextContent(
      `403 scope_missing ${detail}`
    );

    expect(screen.queryByRole('button', { name: akMT('retry') })).not.toBeInTheDocument();
  });

  it('says only that it was refused when the refusal carried nothing', () => {
    renderWithProviders(<RaspErrorState error={undefined} />);

    expect(document.querySelector('[data-test-rasp-error-state-refusal]')).not.toBeInTheDocument();
  });

  it('reads again when the member retries', async () => {
    const onRetry = vi.fn();

    renderWithProviders(<RaspErrorState error={new Error('Network Error')} onRetry={onRetry} />);

    await userEvent.click(screen.getByRole('button', { name: akMT('retry') }));

    expect(onRetry).toHaveBeenCalledOnce();
  });
});
