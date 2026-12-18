import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildRaspCurrentPolicy,
  buildRaspMessageEntry,
  buildRaspPolicyPreview,
  buildRaspThreat,
} from '@tests/factories/rasp-policy';

import { buildRaspAppRow, buildSession } from '@tests/factories';
import { buildRaspApproval } from '@tests/factories/rasp-approvals';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { captureRaspWrite, mockRaspPolicySection, RASP_POLICY_URLS } from '@tests/rasp/policy';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const POLICY = '/dashboard/rasp/policy';
const WRITER = ['apps:read', 'policy:read', 'policy:write'];

/** The device threats and the debug threats, in two categories. */
const DEVICE = [buildRaspThreat({ category: 'device' }), buildRaspThreat({ category: 'device' })];
const DEBUG = [buildRaspThreat({ category: 'debug' })];

const category = (id: string) =>
  document.querySelector<HTMLElement>(`[data-test-rasp-policy-category="${id}"]`);

const categoryToggle = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}`) });

const tile = (label: string) => {
  const tiles = document.querySelector<HTMLElement>('[data-test-rasp-stat-tiles]');

  if (!tiles) {
    throw new Error('The key figures are not on screen.');
  }

  return within(tiles).getByText(label).closest<HTMLElement>('[data-test-rasp-stat-tile]');
};

/** Opens the editor and waits for the catalog. */
const openPolicy = async (path = POLICY) => {
  const rendered = await renderAtRoute(path);

  await screen.findByRole('heading', { level: 1, name: akMT('rasp.policy.title') });

  return rendered;
};

/** Sets one threat's reaction in the draft. */
const draftReaction = async (threatId: string, action: 'WARN' | 'RESTRICT' | 'TERMINATE') => {
  const name = akMT('rasp.policy.reactionFor', { threat: threatId });

  /* The controls are enabled once `me` says the member holds policy:write. */
  await waitFor(() => expect(screen.getByRole('combobox', { name })).toBeEnabled());
  await userEvent.click(screen.getByRole('combobox', { name }));

  await userEvent.click(
    await screen.findByRole('option', { name: akMT(`rasp.policy.actions.${action}`) })
  );
};

describe('RaspPolicyLayout', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe({ scopes: WRITER });
  });

  it('heads every tab with the section, and says nothing suspends protection on the device', async () => {
    mockRaspPolicySection({ threats: DEVICE });

    await openPolicy();

    expect(screen.getByText(akMT('rasp.policy.subtitle'))).toBeInTheDocument();

    const tabs = screen.getByRole('tablist', { name: akMT('rasp.policy.sections') });

    expect(
      within(tabs)
        .getAllByRole('tab')
        .map((tab) => tab.textContent)
    ).toEqual([
      akMT('rasp.policy.tabs.policy'),
      akMT('rasp.policy.tabs.messages'),
      akMT('rasp.policy.tabs.default'),
    ]);

    expect(
      within(tabs).getByRole('tab', { name: akMT('rasp.policy.tabs.policy') })
    ).toHaveAttribute('aria-selected', 'true');

    expect(document.querySelector('[data-test-rasp-freshness]')).not.toBeInTheDocument();
  });

  it('keeps the app of the address on every tab', async () => {
    const app = buildRaspAppRow();

    mockRaspPolicySection({ apps: [app] });

    await openPolicy(`${POLICY}/messages?app=${app.appId}`);

    expect(screen.getByRole('tab', { name: akMT('rasp.policy.tabs.policy') })).toHaveAttribute(
      'href',
      `${POLICY}?app=${app.appId}`
    );

    expect(screen.getByRole('tab', { name: akMT('rasp.policy.tabs.messages') })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });
});

describe('RaspPolicyEditor', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe({ scopes: WRITER });
  });

  it('collapses every category but the first, each counting its live reactions', async () => {
    const [blocked, monitored] = DEVICE;

    mockRaspPolicySection({
      threats: [...DEBUG, ...DEVICE],
      currentPolicy: buildRaspCurrentPolicy({
        document: { defaultAction: 'LOG', rules: { [blocked.id]: { action: 'RESTRICT' } } },
      }),
    });

    await openPolicy();

    const debug = await screen.findByRole('button', {
      name: new RegExp(`^${akMT('rasp.policy.categories.debug')}`),
    });

    expect(debug).toHaveAttribute('aria-expanded', 'true');

    expect(categoryToggle(akMT('rasp.policy.categories.device'))).toHaveAttribute(
      'aria-expanded',
      'false'
    );

    const device = category('device');

    if (!device) {
      throw new Error('The device category is not on screen.');
    }

    expect(
      await within(device).findByText(
        akMT('rasp.policy.reactionCount', {
          reaction: akMT('rasp.policy.reactions.RESTRICT'),
          count: 1,
        })
      )
    ).toBeInTheDocument();

    expect(screen.queryByText(monitored.id)).not.toBeInTheDocument();

    await userEvent.click(categoryToggle(akMT('rasp.policy.categories.device')));

    expect(await screen.findByText(monitored.id)).toBeInTheDocument();
  });

  it('opens on the app the address names and reads its live policy', async () => {
    const apps = [buildRaspAppRow(), buildRaspAppRow()];
    const policyReads: string[] = [];

    mockRaspPolicySection({ apps, threats: DEVICE });

    server.use(
      http.get(RASP_POLICY_URLS.currentPolicy, ({ request }) => {
        policyReads.push(request.url);

        return HttpResponse.json(buildRaspCurrentPolicy({ version: 7, rolloutPercent: 50 }));
      })
    );

    await openPolicy(`${POLICY}?app=${apps[1].appId}`);

    await waitFor(() => expect(policyReads).toHaveLength(1));
    expect(policyReads[0]).toContain(`/apps/${apps[1].appId}/policies/current`);

    expect(
      within(screen.getByRole('combobox', { name: akMT('rasp.policy.app') })).getByText(
        akMT('rasp.policy.appOption', { appId: apps[1].appId, platform: apps[1].platform })
      )
    ).toBeInTheDocument();

    expect(tile(akMT('rasp.policy.tiles.live'))).toHaveTextContent(
      akMT('rasp.policy.version', { version: 7 })
    );
  });

  it('puts the app chosen in the address', async () => {
    const apps = [buildRaspAppRow(), buildRaspAppRow()];

    mockRaspPolicySection({ apps, threats: DEVICE });

    const { router } = await openPolicy();

    await userEvent.click(screen.getByRole('combobox', { name: akMT('rasp.policy.app') }));

    await userEvent.click(
      await screen.findByRole('option', {
        name: akMT('rasp.policy.appOption', { appId: apps[1].appId, platform: apps[1].platform }),
      })
    );

    await waitFor(() => expect(router.state.location.search).toEqual({ app: apps[1].appId }));
  });

  it('says an app without a live policy keeps its built-in one', async () => {
    mockRaspPolicySection({ threats: DEVICE, currentPolicy: null });

    await openPolicy();

    expect(await screen.findByText(akMT('rasp.policy.tiles.noLive'))).toBeInTheDocument();
    expect(tile(akMT('rasp.policy.tiles.monitoring'))).toHaveTextContent(String(DEVICE.length));
  });

  it('counts the requests of this app that wait for a second operator', async () => {
    const app = buildRaspAppRow();

    mockRaspPolicySection({
      apps: [app],
      threats: DEVICE,
      pending: [
        buildRaspApproval({ payload: { appId: app.appId } }),
        buildRaspApproval({ action: 'install.revoke', payload: { appId: app.appId } }),
        buildRaspApproval(),
      ],
    });

    await openPolicy();

    await waitFor(() => expect(tile(akMT('rasp.policy.tiles.waiting'))).toHaveTextContent('1'));
  });

  it('narrows the catalog to the threats whose id matches, opening their category', async () => {
    const [first, second] = DEVICE;

    mockRaspPolicySection({ threats: [...DEBUG, ...DEVICE] });

    await openPolicy();
    await screen.findByText(DEBUG[0].id);

    await userEvent.type(screen.getByLabelText(akMT('rasp.policy.filterLabel')), first.id);

    expect(await screen.findByText(first.id)).toBeInTheDocument();
    expect(screen.queryByText(second.id)).not.toBeInTheDocument();
    expect(screen.queryByText(DEBUG[0].id)).not.toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText(akMT('rasp.policy.filterLabel')));
    await userEvent.type(screen.getByLabelText(akMT('rasp.policy.filterLabel')), 'zzzz-nothing');

    expect(await screen.findByText(akMT('rasp.policy.noMatch'))).toBeInTheDocument();
  });

  it('narrows the catalog to one category', async () => {
    mockRaspPolicySection({ threats: [...DEBUG, ...DEVICE] });

    await openPolicy();
    await screen.findByText(DEBUG[0].id);

    await userEvent.click(screen.getByRole('combobox', { name: akMT('rasp.policy.category') }));

    await userEvent.click(
      await screen.findByRole('option', { name: akMT('rasp.policy.categories.device') })
    );

    expect(await screen.findByText(DEVICE[0].id)).toBeInTheDocument();
    expect(category('debug')).not.toBeInTheDocument();
  });

  it('previews the draft against the version it read, then opens its approval', async () => {
    const app = buildRaspAppRow();
    const live = buildRaspCurrentPolicy();
    const approval = buildRaspApproval();
    const [threat] = DEBUG;

    mockRaspPolicySection({ apps: [app], threats: DEBUG, currentPolicy: live });

    const preview = buildRaspPolicyPreview();

    const previews = captureRaspWrite('post', RASP_POLICY_URLS.preview, () =>
      HttpResponse.json(preview)
    );

    const requests = captureRaspWrite('post', RASP_POLICY_URLS.publishRequest, () =>
      HttpResponse.json({ approval })
    );

    await openPolicy();
    await draftReaction(threat.id, 'RESTRICT');

    expect(screen.getByText(akMT('rasp.policy.rulesSet', { count: 1 }))).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('rasp.policy.publish.request', { count: 1 }) })
    );

    expect(
      await screen.findByText(
        akMT('rasp.policy.publish.opened', { approval: approval.id.slice(0, 8) }),
        { exact: false }
      )
    ).toBeInTheDocument();

    expect(previews[0].url).toContain(`/apps/${app.appId}/policies/preview`);

    expect(previews[0].body).toEqual({
      document: {
        appId: app.appId,
        defaultAction: 'LOG',
        rolloutPercent: 100,
        rules: { [threat.id]: { action: 'RESTRICT' } },
      },
      expectedVersion: live.version,
      expectedEtag: live.etag,
    });

    expect(requests[0].body).toEqual({
      appId: app.appId,
      document: preview.theCommand.document,
      rolloutPercent: 100,
    });
  });

  it('sends the scope, the agreement and the message key a rule names', async () => {
    const [threat] = DEBUG;
    const message = buildRaspMessageEntry();

    mockRaspPolicySection({ threats: DEBUG, messages: [message] });

    const previews = captureRaspWrite('post', RASP_POLICY_URLS.preview, () =>
      HttpResponse.json(buildRaspPolicyPreview())
    );

    captureRaspWrite('post', RASP_POLICY_URLS.publishRequest, () =>
      HttpResponse.json({ approval: buildRaspApproval() })
    );

    await openPolicy();
    await draftReaction(threat.id, 'WARN');

    await userEvent.click(
      screen.getByRole('checkbox', {
        name: akMT('rasp.policy.twoSourcesFor', { threat: threat.id }),
      })
    );

    await userEvent.click(
      screen.getByRole('combobox', { name: akMT('rasp.policy.scopeFor', { threat: threat.id }) })
    );

    await userEvent.click(
      await screen.findByRole('option', { name: akMT('rasp.policy.scopes.Payment') })
    );

    await userEvent.click(
      screen.getByRole('combobox', {
        name: akMT('rasp.policy.messageKeyFor', { threat: threat.id }),
      })
    );

    await userEvent.click(await screen.findByRole('option', { name: message.key }));

    await userEvent.clear(screen.getByLabelText(akMT('rasp.policy.publish.rollout')));
    await userEvent.type(screen.getByLabelText(akMT('rasp.policy.publish.rollout')), '25');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('rasp.policy.publish.request', { count: 1 }) })
    );

    await waitFor(() => expect(previews).toHaveLength(1));

    expect(previews[0].body).toMatchObject({
      document: {
        rolloutPercent: 25,
        rules: {
          [threat.id]: {
            action: 'WARN',
            screenScope: ['Payment'],
            requiresAgreement: true,
            messageKey: message.key,
          },
        },
      },
    });
  });

  it('opens no approval when the preview is refused, and quotes the refusal', async () => {
    const [threat] = DEBUG;

    mockRaspPolicySection({ threats: DEBUG });

    server.use(
      http.post(RASP_POLICY_URLS.preview, () =>
        raspRefusal(400, 'message_key_absent', 'the table carries no bank.warn.gone')
      )
    );

    const requests = captureRaspWrite('post', RASP_POLICY_URLS.publishRequest, () =>
      HttpResponse.json({ approval: buildRaspApproval() })
    );

    await openPolicy();
    await draftReaction(threat.id, 'WARN');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('rasp.policy.publish.request', { count: 1 }) })
    );

    expect(
      await screen.findByText(
        akMT('rasp.policy.publish.refused', {
          refusal: 'message_key_absent — the table carries no bank.warn.gone',
        })
      )
    ).toBeInTheDocument();

    expect(requests).toHaveLength(0);
  });

  it('shows the composed risk and the exception scopes the preview carries', async () => {
    const [threat] = DEBUG;

    mockRaspPolicySection({ threats: DEBUG });

    captureRaspWrite('post', RASP_POLICY_URLS.preview, () =>
      HttpResponse.json(
        buildRaspPolicyPreview({
          document: {
            riskComposition: {
              version: 1,
              freshnessMillis: 30_000,
              families: { hooking: { weight: 50, cap: 70 } },
              attackedOnly: ['hooking'],
              blockAction: 'RESTRICT',
            },
          },
          exceptionScopes: { 'device.virtual_space': 'legacy broad scope' },
        })
      )
    );

    captureRaspWrite('post', RASP_POLICY_URLS.publishRequest, () =>
      HttpResponse.json({ approval: buildRaspApproval() })
    );

    await openPolicy();
    await draftReaction(threat.id, 'WARN');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('rasp.policy.publish.request', { count: 1 }) })
    );

    expect(
      await screen.findByRole('heading', { level: 2, name: akMT('rasp.policy.risk.title') })
    ).toBeInTheDocument();

    expect(
      screen.getByText(akMT('rasp.policy.risk.family', { name: 'hooking', weight: 50, cap: 70 }))
    ).toBeInTheDocument();

    expect(screen.getByText('device.virtual_space: legacy broad scope')).toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.policy.risk.noBlock'))).toBeInTheDocument();

    const bands = screen.getByRole('table', { name: akMT('rasp.policy.risk.bandsCaption') });

    expect(within(bands).getByText('block').closest('tr')).toHaveTextContent('RESTRICT');
    expect(within(bands).getByText('challenge').closest('tr')).toHaveTextContent('WARN');
  });

  it('says so when the preview carries a composed risk it cannot read', async () => {
    const [threat] = DEBUG;

    mockRaspPolicySection({ threats: DEBUG });

    const { theCommand } = buildRaspPolicyPreview();

    /* A section the schema does not name, which the typed factory cannot build. */
    captureRaspWrite('post', RASP_POLICY_URLS.preview, () =>
      HttpResponse.json({
        theCommand: { ...theCommand, document: { riskComposition: { version: 'x' } } },
      })
    );

    captureRaspWrite('post', RASP_POLICY_URLS.publishRequest, () =>
      HttpResponse.json({ approval: buildRaspApproval() })
    );

    await openPolicy();
    await draftReaction(threat.id, 'WARN');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('rasp.policy.publish.request', { count: 1 }) })
    );

    expect(await screen.findByText(akMT('rasp.policy.risk.unreadable'))).toBeInTheDocument();
  });

  it('discards the draft', async () => {
    const [threat] = DEBUG;

    mockRaspPolicySection({ threats: DEBUG });

    await openPolicy();
    await draftReaction(threat.id, 'WARN');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('rasp.policy.publish.discard') })
    );

    expect(screen.getByText(akMT('rasp.policy.rulesSet', { count: 0 }))).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: akMT('rasp.policy.publish.request', { count: 0 }) })
    ).toBeDisabled();
  });

  it('refuses a rollout outside 0 to 100', async () => {
    const [threat] = DEBUG;

    mockRaspPolicySection({ threats: DEBUG });

    await openPolicy();
    await draftReaction(threat.id, 'WARN');

    await userEvent.clear(screen.getByLabelText(akMT('rasp.policy.publish.rollout')));
    await userEvent.type(screen.getByLabelText(akMT('rasp.policy.publish.rollout')), '140');

    expect(screen.getByText(akMT('rasp.policy.publish.rolloutInvalid'))).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: akMT('rasp.policy.publish.request', { count: 1 }) })
    ).toBeDisabled();
  });

  it('lets a member without policy:write read the policy, and nothing more', async () => {
    const [threat] = DEBUG;

    mockRaspMe({ scopes: ['apps:read', 'policy:read'] });
    mockRaspPolicySection({ threats: DEBUG });

    await openPolicy();

    expect(await screen.findByText(akMT('rasp.policy.readOnly'))).toBeInTheDocument();

    expect(
      await screen.findByRole('combobox', {
        name: akMT('rasp.policy.reactionFor', { threat: threat.id }),
      })
    ).toBeDisabled();

    expect(screen.queryByText(akMT('rasp.policy.tiles.waiting'))).not.toBeInTheDocument();
  });

  it('quotes a refused catalog', async () => {
    mockRaspPolicySection();

    server.use(
      http.get(RASP_POLICY_URLS.threats, () => raspRefusal(403, 'scope_missing', 'apps:read'))
    );

    await openPolicy();

    expect(await screen.findByText('403 scope_missing apps:read')).toBeInTheDocument();
  });

  it('quotes a refused live policy', async () => {
    mockRaspPolicySection({ threats: DEBUG });

    server.use(http.get(RASP_POLICY_URLS.currentPolicy, () => raspRefusal(404, 'app_not_found')));

    await openPolicy();

    expect(await screen.findByText('404 app_not_found')).toBeInTheDocument();
  });

  it('says a tenant without apps has no policy to show', async () => {
    mockRaspPolicySection({ apps: [] });

    await openPolicy();

    expect(await screen.findByText(akMT('rasp.policy.noAppsTitle'))).toBeInTheDocument();
  });
});
