import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';
import { AkToaster } from '@irene/ui/ak-toaster';

import {
  buildOrganization,
  buildOrganizationMe,
  buildOrganizationSigningCertificate,
  buildSession,
} from '@tests/factories';

import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { CertUploadForm } from './cert-upload-form';
import { fileToBase64 } from './file-to-base64';

const SETTINGS_ADDRESS = '/dashboard/organization/settings';

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

/** The file control of the picker with this id. */
const pickerFor = (id: string) =>
  document.querySelector(`[data-test-org-signing-cert-file="${id}"]`) as HTMLInputElement;

const p12File = () => new File(['certificate bytes'], 'release.p12');
const profileFile = () => new File(['profile bytes'], 'release.mobileprovision');

/** Opens the form and waits for it to be drawn. */
const openForm = async (handlers: { onUploaded?: () => void; onCancel?: () => void } = {}) => {
  const user = userEvent.setup();

  renderAtAddress(
    <Fragment>
      <CertUploadForm
        onUploaded={handlers.onUploaded ?? (() => {})}
        onCancel={handlers.onCancel ?? (() => {})}
      />

      <AkToaster />
    </Fragment>,
    SETTINGS_ADDRESS
  );

  await waitFor(() => expect(markerFor('org-signing-cert-upload-form')).not.toBeNull());

  return user;
};

/** Fills in everything the endpoint requires. */
const fillRequired = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.upload(pickerFor('p12'), p12File());
  await user.upload(pickerFor('profile'), profileFile());
  await user.type(markerFor('org-signing-cert-password-input') as HTMLElement, 'hunter2');
};

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession());

  organizationStore
    .getState()
    .select(buildOrganization({ id: 42 }), buildOrganizationMe({ is_owner: true }));
});

describe('choosing the files a certificate is made of', () => {
  it('holds the save control back until both files and the password are given', async () => {
    const user = await openForm();

    expect(markerFor('org-signing-cert-upload')).toBeDisabled();

    await user.upload(pickerFor('p12'), p12File());
    await user.upload(pickerFor('profile'), profileFile());

    expect(markerFor('org-signing-cert-upload')).toBeDisabled();

    await user.type(markerFor('org-signing-cert-password-input') as HTMLElement, 'hunter2');

    expect(markerFor('org-signing-cert-upload')).toBeEnabled();
  });

  it('names the file that was chosen in place of the control', async () => {
    const user = await openForm();

    await user.upload(pickerFor('p12'), p12File());

    expect(await screen.findByText('release.p12')).toBeInTheDocument();
  });

  it('gives the control back when the chosen file is taken off', async () => {
    const user = await openForm();

    await user.upload(pickerFor('p12'), p12File());

    await user.click(
      document.querySelector('[data-test-org-signing-cert-file-clear="p12"]') as HTMLElement
    );

    await waitFor(() => expect(pickerFor('p12')).not.toBeNull());
  });
});

describe('storing the certificate', () => {
  it('sends both files encoded, with the name and the bundle id trimmed', async () => {
    let sent: Record<string, unknown> = {};

    server.use(
      http.post(`*/${OrganizationEndpoints.signingCertificates('*')}`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;

        return HttpResponse.json(buildOrganizationSigningCertificate());
      })
    );

    const onUploaded = vi.fn();

    const user = await openForm({ onUploaded });

    await user.type(markerFor('org-signing-cert-name-input') as HTMLElement, 'Release');
    await user.type(markerFor('org-signing-cert-bundle-id-input') as HTMLElement, ' com.app ');

    await fillRequired(user);

    await user.click(markerFor('org-signing-cert-upload') as HTMLElement);

    await waitFor(() => expect(onUploaded).toHaveBeenCalledTimes(1));

    expect(sent).toEqual({
      p12: await fileToBase64(p12File()),
      mobileprovision: await fileToBase64(profileFile()),
      password: 'hunter2',
      name: 'Release',
      bundle_id: 'com.app',
    });

    expect(await screen.findByText(akMT('cyod.signingCert.uploadSuccess'))).toBeInTheDocument();
  });

  it('clears what was typed once the certificate is stored', async () => {
    server.use(
      http.post(`*/${OrganizationEndpoints.signingCertificates('*')}`, () =>
        HttpResponse.json(buildOrganizationSigningCertificate())
      )
    );

    const user = await openForm();

    await user.type(markerFor('org-signing-cert-name-input') as HTMLElement, 'Release');

    await fillRequired(user);

    await user.click(markerFor('org-signing-cert-upload') as HTMLElement);

    await waitFor(() => expect(markerFor('org-signing-cert-name-input')).toHaveValue(''));

    expect(markerFor('org-signing-cert-upload')).toBeDisabled();
  });

  it('reports the reason the certificate was refused', async () => {
    server.use(
      http.post(`*/${OrganizationEndpoints.signingCertificates('*')}`, () =>
        HttpResponse.json({ detail: 'the password does not open the file' }, { status: 400 })
      )
    );

    const user = await openForm();

    await fillRequired(user);

    await user.click(markerFor('org-signing-cert-upload') as HTMLElement);

    expect(await screen.findByText('the password does not open the file')).toBeInTheDocument();
  });

  it('leaves the form alone on the control that closes it', async () => {
    const onCancel = vi.fn();

    const user = await openForm({ onCancel });

    await user.click(markerFor('org-signing-cert-cancel') as HTMLElement);

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe('what a refusal with no reason reads as', () => {
  it('stands in a reason where the certificate was refused without one', async () => {
    server.use(
      http.post(`*/${OrganizationEndpoints.signingCertificates('*')}`, () => HttpResponse.error())
    );

    const user = await openForm();

    await fillRequired(user);

    await user.click(markerFor('org-signing-cert-upload') as HTMLElement);

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });
});
