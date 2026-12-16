import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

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

import { SigningCertificatePanel } from './signing-certificate';

const SETTINGS_ADDRESS = '/dashboard/organization/settings';

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

const markersFor = (name: string) => document.querySelectorAll(`[data-test-${name}]`);

/** A page holding the rows it is given. */
const pageOf = (results: unknown[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

/** Answers the certificate endpoint with these certificates. */
const withCertificates = (certificates: unknown[]) =>
  server.use(
    http.get(`*/${OrganizationEndpoints.signingCertificates('*')}`, () =>
      HttpResponse.json(pageOf(certificates))
    )
  );

/** Opens the panel and waits for the section it draws. */
const openPanel = async () => {
  const user = userEvent.setup();

  renderAtAddress(
    <Fragment>
      <SigningCertificatePanel />

      <AkToaster />
    </Fragment>,
    SETTINGS_ADDRESS
  );

  await waitFor(() => expect(markerFor('org-signing-cert')).not.toBeNull());

  return user;
};

/** Opens the drawer on the certificates already held. */
const openExisting = async () => {
  const user = await openPanel();

  await user.click(markerFor('org-signing-cert-existing-link') as HTMLElement);

  await waitFor(() => expect(markerFor('org-signing-cert-list')).not.toBeNull());

  return user;
};

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession());

  organizationStore
    .getState()
    .select(buildOrganization({ id: 42 }), buildOrganizationMe({ is_owner: true }));
});

describe('the drawer the certificates are kept behind', () => {
  it('opens on the upload form from the heading control', async () => {
    withCertificates([]);

    const user = await openPanel();

    await user.click(markerFor('org-signing-cert-open') as HTMLElement);

    await waitFor(() => expect(markerFor('org-signing-cert-upload-form')).not.toBeNull());
  });

  it('opens on the certificates held from the link in the explanation', async () => {
    withCertificates([]);

    await openExisting();

    expect(markerFor('org-signing-cert-upload-form')).toBeNull();
  });

  it('says so where the organization holds none', async () => {
    withCertificates([]);

    await openExisting();

    await waitFor(() => expect(markerFor('org-signing-cert-empty')).not.toBeNull());
  });

  it('heads the list where the organization holds some', async () => {
    withCertificates([buildOrganizationSigningCertificate({ id: 1, name: 'Release' })]);

    await openExisting();

    expect(await screen.findByText('Release')).toBeInTheDocument();
    expect(markerFor('org-signing-cert-list-heading')).not.toBeNull();
  });

  it('steps between the two halves of the drawer', async () => {
    withCertificates([]);

    const user = await openPanel();

    await user.click(markerFor('org-signing-cert-open') as HTMLElement);

    await user.click(markerFor('org-signing-cert-existing-tab') as HTMLElement);

    await waitFor(() => expect(markerFor('org-signing-cert-list')).not.toBeNull());

    await user.click(markerFor('org-signing-cert-add-tab') as HTMLElement);

    await waitFor(() => expect(markerFor('org-signing-cert-upload-form')).not.toBeNull());
  });
});

describe('what a certificate card says about it', () => {
  it('badges the one apps are re-signed with and offers nothing to press on it', async () => {
    withCertificates([buildOrganizationSigningCertificate({ id: 1, is_active: true })]);

    await openExisting();

    await waitFor(() => expect(markerFor('org-signing-cert-active-badge')).not.toBeNull());

    expect(markerFor('org-signing-cert-activate')).toBeNull();
  });

  it('marks an expired certificate and offers no way to activate it', async () => {
    withCertificates([
      buildOrganizationSigningCertificate({ id: 1, is_active: false, is_expired: true }),
    ]);

    await openExisting();

    await waitFor(() =>
      expect(markerFor('org-signing-cert-status')).toHaveTextContent(akMT('expired'))
    );

    expect(markerFor('org-signing-cert-activate')).toBeNull();
  });

  it('writes the name it stands in for a certificate that carries none', async () => {
    withCertificates([
      buildOrganizationSigningCertificate({ id: 1, name: null, app_id: null, expires_at: null }),
    ]);

    await openExisting();

    await waitFor(() =>
      expect(markerFor('org-signing-cert-name')).toHaveTextContent(akMT('cyod.signingCert.unnamed'))
    );
  });

  it('holds the delete control back on the active one while others remain', async () => {
    withCertificates([
      buildOrganizationSigningCertificate({ id: 1, is_active: true }),
      buildOrganizationSigningCertificate({ id: 2, is_active: false }),
    ]);

    await openExisting();

    await waitFor(() => expect(markersFor('org-signing-cert-card')).toHaveLength(2));

    expect(markersFor('org-signing-cert-delete')[0]).toBeDisabled();
    expect(markersFor('org-signing-cert-delete')[1]).toBeEnabled();
  });
});

describe('changing which certificate apps are re-signed with', () => {
  it('reports the certificate it made active', async () => {
    withCertificates([buildOrganizationSigningCertificate({ id: 7, is_active: false })]);

    server.use(
      http.post(`*/${OrganizationEndpoints.activateSigningCertificate('*', '*')}`, () =>
        HttpResponse.json(buildOrganizationSigningCertificate({ id: 7, is_active: true }))
      )
    );

    const user = await openExisting();

    await user.click(await screen.findByText(akMT('cyod.signingCert.makeActive')));

    expect(await screen.findByText(akMT('cyod.signingCert.activated'))).toBeInTheDocument();
  });

  it('reports the reason the change was refused', async () => {
    withCertificates([buildOrganizationSigningCertificate({ id: 7, is_active: false })]);

    server.use(
      http.post(`*/${OrganizationEndpoints.activateSigningCertificate('*', '*')}`, () =>
        HttpResponse.json({ detail: 'the certificate has been revoked' }, { status: 400 })
      )
    );

    const user = await openExisting();

    await user.click(await screen.findByText(akMT('cyod.signingCert.makeActive')));

    expect(await screen.findByText('the certificate has been revoked')).toBeInTheDocument();
  });
});

describe('removing a certificate', () => {
  /** Opens the question asked before the only certificate held is removed. */
  const askToDelete = async () => {
    withCertificates([buildOrganizationSigningCertificate({ id: 7, name: 'Release' })]);

    const user = await openExisting();

    await waitFor(() => expect(markerFor('org-signing-cert-delete')).not.toBeNull());

    await user.click(markerFor('org-signing-cert-delete') as HTMLElement);

    await waitFor(() => expect(markerFor('org-signing-cert-delete-confirm')).not.toBeNull());

    return user;
  };

  it('names the certificate in the question and says why it cannot be undone', async () => {
    await askToDelete();

    expect(markerFor('org-signing-cert-delete-question')).toHaveTextContent('Release');
    expect(markerFor('org-signing-cert-delete-reason')).not.toBeNull();
  });

  it('steps back to the list from the question', async () => {
    const user = await askToDelete();

    await user.click(markerFor('org-signing-cert-delete-confirm-no') as HTMLElement);

    await waitFor(() => expect(markerFor('org-signing-cert-delete-confirm')).toBeNull());
  });

  it('steps back to the list from the header control', async () => {
    const user = await askToDelete();

    await user.click(markerFor('org-signing-cert-back') as HTMLElement);

    await waitFor(() => expect(markerFor('org-signing-cert-delete-confirm')).toBeNull());
  });

  it('reports the certificate it removed', async () => {
    server.use(
      http.delete(`*/${OrganizationEndpoints.signingCertificate('*', '*')}`, () =>
        HttpResponse.json({}, { status: 204 })
      )
    );

    const user = await askToDelete();

    await user.click(markerFor('org-signing-cert-delete-confirm-yes') as HTMLElement);

    expect(await screen.findByText(akMT('cyod.signingCert.deleted'))).toBeInTheDocument();
  });

  it('reports the reason the certificate could not be removed', async () => {
    server.use(
      http.delete(`*/${OrganizationEndpoints.signingCertificate('*', '*')}`, () =>
        HttpResponse.json({ detail: 'the certificate is in use' }, { status: 400 })
      )
    );

    const user = await askToDelete();

    await user.click(markerFor('org-signing-cert-delete-confirm-yes') as HTMLElement);

    expect(await screen.findByText('the certificate is in use')).toBeInTheDocument();
  });
});

describe('what a refusal with no reason reads as', () => {
  /** Opens the certificates held, with one that may be made active. */
  const openWithOne = async (name: string | null = 'Release') => {
    withCertificates([buildOrganizationSigningCertificate({ id: 7, name, is_active: false })]);

    return await openExisting();
  };

  it('stands in a reason where the activation carries none', async () => {
    server.use(
      http.post(`*/${OrganizationEndpoints.activateSigningCertificate('*', '*')}`, () =>
        HttpResponse.error()
      )
    );

    const user = await openWithOne();

    await user.click(await screen.findByText(akMT('cyod.signingCert.makeActive')));

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });

  it('stands in a reason where the removal carries none', async () => {
    server.use(
      http.delete(`*/${OrganizationEndpoints.signingCertificate('*', '*')}`, () =>
        HttpResponse.error()
      )
    );

    const user = await openWithOne();

    await waitFor(() => expect(markerFor('org-signing-cert-delete')).not.toBeNull());

    await user.click(markerFor('org-signing-cert-delete') as HTMLElement);

    await user.click(markerFor('org-signing-cert-delete-confirm-yes') as HTMLElement);

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });

  it('names an unnamed certificate in the question by what stands in for it', async () => {
    const user = await openWithOne(null);

    await waitFor(() => expect(markerFor('org-signing-cert-delete')).not.toBeNull());

    await user.click(markerFor('org-signing-cert-delete') as HTMLElement);

    await waitFor(() =>
      expect(markerFor('org-signing-cert-delete-question')).toHaveTextContent(
        akMT('cyod.signingCert.unnamed')
      )
    );
  });
});
