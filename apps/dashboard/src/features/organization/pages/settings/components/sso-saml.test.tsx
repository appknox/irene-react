import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { AkToaster } from '@irene/ui/ak-toaster';

import {
  buildOrganization,
  buildOrganizationMe,
  buildSamlIdpMetadata,
  buildSamlSpMetadata,
  buildSession,
} from '@tests/factories';

import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { SsoSaml } from './sso-saml';

const SETTINGS_ADDRESS = '/dashboard/organization/settings';

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

const markersFor = (name: string) => document.querySelectorAll(`[data-test-${name}]`);

/** The XML a provider's metadata is uploaded as. */
const IDP_XML = '<EntityDescriptor entityID="https://idp.example.com" />';

/** Answers the two metadata endpoints, with or without a provider set up. */
const withMetadata = ({
  idp = null,
  sp = buildSamlSpMetadata(),
}: {
  idp?: ReturnType<typeof buildSamlIdpMetadata> | null;
  sp?: ReturnType<typeof buildSamlSpMetadata>;
} = {}) =>
  server.use(
    http.get(`*/${OrganizationEndpoints.samlIdpMetadata('*')}`, () =>
      idp === null
        ? HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND })
        : HttpResponse.json(idp)
    ),

    http.get(`*/${OrganizationEndpoints.samlSpMetadata()}`, () => HttpResponse.json(sp))
  );

/** Opens the section and waits for what Appknox publishes to be drawn. */
const openSaml = async ({ isSsoEnabled = false } = {}) => {
  const user = userEvent.setup();

  renderAtAddress(
    <Fragment>
      <SsoSaml isSsoEnabled={isSsoEnabled} />

      <AkToaster />
    </Fragment>,
    SETTINGS_ADDRESS
  );

  await waitFor(() => expect(markerFor('sso-saml-sp')).not.toBeNull());

  return user;
};

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession());

  organizationStore
    .getState()
    .select(buildOrganization({ id: 42 }), buildOrganizationMe({ is_owner: true }));

  withMetadata();
});

describe('what Appknox publishes about itself', () => {
  it('reads the fields an identity provider is configured from', async () => {
    withMetadata({
      sp: buildSamlSpMetadata({
        entity_id: 'https://appknox.example',
        acs_url: 'https://appknox.example/acs',
        named_id_format: 'emailAddress',
      }),
    });

    await openSaml();

    await waitFor(() => expect(markersFor('sso-saml-sp-value')).toHaveLength(3));

    expect(markersFor('sso-saml-sp-value')[0]).toHaveTextContent('https://appknox.example');
    expect(markersFor('sso-saml-sp-value')[2]).toHaveTextContent('emailAddress');
  });

  it('reads the same thing as XML when that format is chosen', async () => {
    withMetadata({ sp: buildSamlSpMetadata({ metadata: '<EntityDescriptor />' }) });

    const user = await openSaml();

    await user.click(markerFor('sso-saml-sp-xml') as HTMLElement);

    await waitFor(() =>
      expect(markerFor('sso-saml-sp-xml-input')).toHaveValue('<EntityDescriptor />')
    );

    expect(markerFor('sso-saml-sp-label')).toBeNull();
  });

  it('copies the XML to the clipboard', async () => {
    withMetadata({ sp: buildSamlSpMetadata({ metadata: '<EntityDescriptor />' }) });

    const user = await openSaml();

    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    await user.click(markerFor('sso-saml-sp-xml') as HTMLElement);

    await user.click(markerFor('sso-saml-sp-copy') as HTMLElement);

    expect(writeText).toHaveBeenCalledWith('<EntityDescriptor />');

    writeText.mockRestore();
  });
});

describe('what Appknox was told about the identity provider', () => {
  it('reads the provider back as fields and fingerprints', async () => {
    withMetadata({
      idp: buildSamlIdpMetadata({
        entity_id: 'https://idp.example.com',
        certificate: {
          issuer: 'Example CA',
          issued_on: '2025-01-02T00:00:00Z',
          expires_on: '2026-01-02T00:00:00Z',
          fingerprint_sha256: 'AA:BB',
          fingerprint_sha1: 'CC:DD',
        },
      }),
    });

    await openSaml();

    expect(await screen.findByText('https://idp.example.com')).toBeInTheDocument();
    expect(screen.getByText('Example CA')).toBeInTheDocument();
    expect(screen.getByText('02 Jan 2025')).toBeInTheDocument();
    expect(markerFor('sso-saml-idp-sha256')).toHaveTextContent('AA:BB');
    expect(markerFor('sso-saml-idp-sha1')).toHaveTextContent('CC:DD');
  });

  it('leaves a date out where the certificate carries none', async () => {
    withMetadata({
      idp: buildSamlIdpMetadata({
        certificate: {
          issuer: 'Example CA',
          issued_on: '',
          expires_on: '',
          fingerprint_sha256: 'AA:BB',
          fingerprint_sha1: 'CC:DD',
        },
      }),
    });

    await openSaml();

    expect(await screen.findByText('Example CA')).toBeInTheDocument();
    expect(screen.queryByText('Invalid Date')).not.toBeInTheDocument();
  });

  it('offers no way to remove the provider while sign-on is on', async () => {
    withMetadata({ idp: buildSamlIdpMetadata() });

    await openSaml({ isSsoEnabled: true });

    await waitFor(() => expect(markerFor('sso-saml-idp-title')).not.toBeNull());

    expect(markerFor('sso-saml-idp-delete')).toBeNull();
  });
});

describe('removing the identity provider', () => {
  /** Opens the question asked before the provider is removed. */
  const askToDelete = async () => {
    withMetadata({ idp: buildSamlIdpMetadata() });

    const user = await openSaml();

    await waitFor(() => expect(markerFor('sso-saml-idp-delete')).not.toBeNull());

    await user.click(markerFor('sso-saml-idp-delete') as HTMLElement);

    await waitFor(() => expect(markerFor('sso-saml-delete-question')).not.toBeNull());

    return user;
  };

  it('reports the provider it removed', async () => {
    server.use(
      http.delete(`*/${OrganizationEndpoints.samlIdpMetadata('*')}`, () =>
        HttpResponse.json({}, { status: 204 })
      )
    );

    const user = await askToDelete();

    await user.click(screen.getByRole('button', { name: akMT('delete') }));

    expect(await screen.findByText(akMT('ssoSettings.saml.deletedIdp'))).toBeInTheDocument();
  });

  it('reports the reason the provider could not be removed', async () => {
    server.use(
      http.delete(`*/${OrganizationEndpoints.samlIdpMetadata('*')}`, () =>
        HttpResponse.json({ detail: 'sign-on is enforced' }, { status: 400 })
      )
    );

    const user = await askToDelete();

    await user.click(screen.getByRole('button', { name: akMT('delete') }));

    expect(await screen.findByText('sign-on is enforced')).toBeInTheDocument();
  });

  it('steps back from the question', async () => {
    const user = await askToDelete();

    await user.click(screen.getByRole('button', { name: akMT('cancel') }));

    await waitFor(() => expect(markerFor('sso-saml-delete-question')).toBeNull());
  });
});

describe('uploading the identity provider metadata', () => {
  /** Opens the editor by choosing a file through the control. */
  const chooseFile = async (xml = IDP_XML) => {
    const user = await openSaml();

    await waitFor(() => expect(markerFor('sso-saml-idp-file-input')).not.toBeNull());

    await user.upload(
      markerFor('sso-saml-idp-file-input') as HTMLInputElement,
      new File([xml], 'idp.xml', { type: 'text/xml' })
    );

    await waitFor(() => expect(markerFor('sso-saml-idp-xml-input')).not.toBeNull());

    return user;
  };

  it('invites a file to be dropped or chosen while no provider is set up', async () => {
    await openSaml();

    await waitFor(() => expect(markerFor('sso-saml-idp-upload-text')).not.toBeNull());

    expect(markerFor('sso-saml-idp-browse')).not.toBeNull();
  });

  it('reads a chosen file into the editor', async () => {
    await chooseFile();

    expect(markerFor('sso-saml-idp-xml-input')).toHaveValue(IDP_XML);
  });

  it('reads a dropped file into the editor', async () => {
    const user = await openSaml();

    await waitFor(() => expect(markerFor('sso-saml-idp-dropzone')).not.toBeNull());

    const file = new File([IDP_XML], 'idp.xml', { type: 'text/xml' });

    await user.pointer({ target: markerFor('sso-saml-idp-dropzone') as HTMLElement });

    const dropped = new Event('drop', { bubbles: true });

    Object.defineProperty(dropped, 'dataTransfer', { value: { files: [file] } });

    markerFor('sso-saml-idp-dropzone')?.dispatchEvent(dropped);

    await waitFor(() => expect(markerFor('sso-saml-idp-xml-input')).toHaveValue(IDP_XML));
  });

  it('goes back to the dropzone when the editor is left', async () => {
    const user = await chooseFile();

    await user.click(markerFor('sso-saml-idp-cancel') as HTMLElement);

    await waitFor(() => expect(markerFor('sso-saml-idp-dropzone')).not.toBeNull());
  });

  it('refuses a document that is not well-formed XML', async () => {
    const user = await chooseFile('<EntityDescriptor');

    await user.click(markerFor('sso-saml-idp-submit') as HTMLElement);

    expect(await screen.findByText(akMT('xmlError'))).toBeInTheDocument();
  });

  it('sends the edited document and reports it was stored', async () => {
    let contentType: string | null = null;

    server.use(
      http.post(`*/${OrganizationEndpoints.samlIdpMetadata('*')}`, ({ request }) => {
        contentType = request.headers.get('content-type');

        return HttpResponse.json(buildSamlIdpMetadata());
      })
    );

    const user = await chooseFile();

    await user.click(markerFor('sso-saml-idp-submit') as HTMLElement);

    expect(await screen.findByText(akMT('ssoSettings.saml.successMessage'))).toBeInTheDocument();

    expect(contentType).toContain('multipart/form-data');
  });

  it('reports the reason the document was refused', async () => {
    server.use(
      http.post(`*/${OrganizationEndpoints.samlIdpMetadata('*')}`, () =>
        HttpResponse.json({ detail: 'the entity id is already in use' }, { status: 400 })
      )
    );

    const user = await chooseFile();

    await user.click(markerFor('sso-saml-idp-submit') as HTMLElement);

    expect(await screen.findByText('the entity id is already in use')).toBeInTheDocument();
  });
});
