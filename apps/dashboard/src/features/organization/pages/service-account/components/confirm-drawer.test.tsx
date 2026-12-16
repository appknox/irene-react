import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { ConfirmDrawer } from './confirm-drawer';

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

describe('the question asked before an account is changed for good', () => {
  it('says Ok on the control that goes ahead where no other wording is given', async () => {
    render(
      <ConfirmDrawer isOpen onConfirm={() => {}} onCancel={() => {}}>
        <p>Withdraw this account?</p>
      </ConfirmDrawer>
    );

    await waitFor(() => expect(markerFor('service-account-confirm-drawer')).not.toBeNull());

    expect(markerFor('service-account-confirm-drawer-confirm')).toHaveTextContent(akMT('ok'));
    expect(screen.getByText('Withdraw this account?')).toBeInTheDocument();
  });

  it('offers both controls while nothing is in flight', async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();

    render(
      <ConfirmDrawer isOpen onConfirm={onConfirm} onCancel={() => {}}>
        <p>Withdraw this account?</p>
      </ConfirmDrawer>
    );

    await waitFor(() => expect(markerFor('service-account-confirm-drawer')).not.toBeNull());

    expect(markerFor('service-account-confirm-drawer-cancel')).toBeEnabled();

    await user.click(markerFor('service-account-confirm-drawer-confirm') as HTMLElement);

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('holds the control that steps back while the action is in flight', async () => {
    render(
      <ConfirmDrawer isOpen isWorking onConfirm={() => {}} onCancel={() => {}}>
        <p>Withdraw this account?</p>
      </ConfirmDrawer>
    );

    await waitFor(() => expect(markerFor('service-account-confirm-drawer')).not.toBeNull());

    expect(markerFor('service-account-confirm-drawer-cancel')).toBeDisabled();
  });

  it('leaves things as they are when the panel is closed', async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();

    render(
      <ConfirmDrawer isOpen onConfirm={() => {}} onCancel={onCancel}>
        <p>Withdraw this account?</p>
      </ConfirmDrawer>
    );

    await waitFor(() => expect(markerFor('service-account-confirm-drawer')).not.toBeNull());

    await user.keyboard('{Escape}');

    await waitFor(() => expect(onCancel).toHaveBeenCalled());
  });
});
