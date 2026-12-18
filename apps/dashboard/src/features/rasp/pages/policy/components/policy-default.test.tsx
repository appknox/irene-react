import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { buildRaspProfile, buildSession } from '@tests/factories';
import { buildRaspDefaultPolicy } from '@tests/factories/rasp-policy';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { captureRaspWrite, mockRaspPolicySection, RASP_POLICY_URLS } from '@tests/rasp/policy';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const DEFAULT = '/dashboard/rasp/policy/default';
const WRITER = ['apps:read', 'policy:read', 'policy:write'];

/** Opens the tab and waits for its panel. */
const openDefault = async () => {
  await renderAtRoute(DEFAULT);

  await screen.findByRole('heading', { level: 2, name: akMT('rasp.policy.default.title') });
};

describe('RaspPolicyDefault', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe({ scopes: WRITER });
  });

  it('names the profile new apps start on', async () => {
    const chosen = buildRaspDefaultPolicy();

    mockRaspPolicySection({ defaultPolicy: chosen });

    await openDefault();

    expect(await screen.findByText(chosen.profileName)).toBeInTheDocument();

    expect(
      screen.getByText(akMT('rasp.policy.default.revision', { revision: chosen.revision }))
    ).toBeInTheDocument();
  });

  it('says a tenant without a default leaves new apps on their built-in policy', async () => {
    mockRaspPolicySection({ defaultPolicy: null });

    await openDefault();

    expect(await screen.findByText(akMT('rasp.policy.default.none'))).toBeInTheDocument();
  });

  it('offers only monitor baselines, and pins the revision chosen', async () => {
    const monitor = buildRaspProfile({
      isBaseline: true,
      defaultResponses: { 'device.root': { action: 'LOG' } },
    });

    const blocking = buildRaspProfile({
      isBaseline: true,
      defaultResponses: { 'device.root': { action: 'TERMINATE' } },
    });

    mockRaspPolicySection({ profiles: [monitor, blocking] });

    const choices = captureRaspWrite('put', RASP_POLICY_URLS.defaultPolicy, () =>
      HttpResponse.json({ default: buildRaspDefaultPolicy() })
    );

    await openDefault();

    await userEvent.click(
      screen.getByRole('combobox', { name: akMT('rasp.policy.default.choose') })
    );

    expect(
      screen.queryByRole('option', { name: new RegExp(blocking.name) })
    ).not.toBeInTheDocument();

    await userEvent.click(
      await screen.findByRole('option', {
        name: akMT('rasp.policy.default.profileOption', {
          name: monitor.name,
          revision: monitor.revision,
        }),
      })
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('rasp.policy.default.use') }));

    expect(await screen.findByText(akMT('rasp.policy.default.chosen'))).toBeInTheDocument();
    expect(choices[0].body).toEqual({ profileId: monitor.id, revision: monitor.revision });
  });

  it('creates a monitor baseline and makes it the default', async () => {
    const created = buildRaspProfile({ isBaseline: true });

    mockRaspPolicySection();

    const profiles = captureRaspWrite('post', RASP_POLICY_URLS.profiles, () =>
      HttpResponse.json({ profile: created })
    );

    const choices = captureRaspWrite('put', RASP_POLICY_URLS.defaultPolicy, () =>
      HttpResponse.json({ default: buildRaspDefaultPolicy() })
    );

    await openDefault();

    await userEvent.type(
      screen.getByLabelText(akMT('rasp.policy.default.create')),
      `  ${created.name}  `
    );

    await userEvent.click(
      screen.getByRole('button', { name: akMT('rasp.policy.default.createAndSelect') })
    );

    expect(await screen.findByText(akMT('rasp.policy.default.created'))).toBeInTheDocument();

    expect(profiles[0].body).toMatchObject({
      name: created.name,
      protections: [],
      defaultResponses: {},
      isBaseline: true,
    });

    expect(choices[0].body).toEqual({ profileId: created.id, revision: created.revision });
  });

  it('quotes a refused choice', async () => {
    mockRaspPolicySection();

    server.use(http.post(RASP_POLICY_URLS.profiles, () => raspRefusal(409, 'profile_name_taken')));

    await openDefault();

    await userEvent.type(screen.getByLabelText(akMT('rasp.policy.default.create')), 'Monitor');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('rasp.policy.default.createAndSelect') })
    );

    expect(
      await screen.findByText(
        akMT('rasp.policy.default.refused', { refusal: 'profile_name_taken' })
      )
    ).toBeInTheDocument();
  });

  it('shows the default to a member without policy:write, and nothing to change it', async () => {
    mockRaspMe({ scopes: ['apps:read', 'policy:read'] });
    mockRaspPolicySection({ defaultPolicy: null });

    await openDefault();
    await screen.findByText(akMT('rasp.policy.default.none'));

    expect(
      screen.queryByRole('button', { name: akMT('rasp.policy.default.use') })
    ).not.toBeInTheDocument();
  });

  it('quotes a refused read of the default and of the profiles', async () => {
    mockRaspPolicySection();

    server.use(
      http.get(RASP_POLICY_URLS.defaultPolicy, () => raspRefusal(403, 'scope_missing')),
      http.get(RASP_POLICY_URLS.profiles, () => raspRefusal(500, 'profiles_unavailable'))
    );

    await openDefault();

    await waitFor(() => expect(screen.getByText('403 scope_missing')).toBeInTheDocument());
    expect(await screen.findByText('500 profiles_unavailable')).toBeInTheDocument();
  });
});
