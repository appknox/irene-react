import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildRaspCurrentPolicy,
  buildRaspLocaleTable,
  buildRaspMessageEntry,
} from '@tests/factories/rasp-policy';

import { buildRaspAppRow, buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { captureRaspWrite, mockRaspPolicySection, RASP_POLICY_URLS } from '@tests/rasp/policy';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const MESSAGES = '/dashboard/rasp/policy/messages';
const WRITER = ['apps:read', 'policy:read', 'policy:write'];

const tile = (label: string) => {
  const tiles = document.querySelector<HTMLElement>('[data-test-rasp-stat-tiles]');

  if (!tiles) {
    throw new Error('The key figures are not on screen.');
  }

  return within(tiles).getByText(label).closest<HTMLElement>('[data-test-rasp-stat-tile]');
};

/** Opens the Messages tab and waits for its table. */
const openMessages = async (path = MESSAGES) => {
  await renderAtRoute(path);

  await screen.findByRole('heading', { level: 2, name: akMT('rasp.policy.messages.title') });
};

describe('RaspPolicyMessages', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe({ scopes: WRITER });
  });

  it('lists each key with its text per language, and marks the ones that fall back', async () => {
    const app = buildRaspAppRow();
    const english = buildRaspMessageEntry({ appId: app.appId, language: 'en' });
    const german = buildRaspMessageEntry({ ...english, id: 'de', language: 'de', text: 'Hallo' });

    mockRaspPolicySection({ apps: [app], messages: [english, german] });

    await openMessages();

    const row = (await screen.findByText(english.key)).closest('tr');

    if (!row) {
      throw new Error('The key has no row.');
    }

    expect(within(row).getByText(english.text)).toBeInTheDocument();
    expect(within(row).getByText(german.text)).toBeInTheDocument();
    expect(within(row).getByText(akMT('rasp.policy.messages.missing'))).toBeInTheDocument();

    expect(
      screen.getByText(akMT('rasp.policy.messages.counts', { keys: 1, texts: 2 }))
    ).toBeInTheDocument();
  });

  it('counts, per locale, the keys the live policy names that the table cannot fill', async () => {
    const policy = buildRaspCurrentPolicy({
      document: {
        rules: { 'device.root': { action: 'WARN', messageKey: 'bank.warn.rooted' } },
        toolRules: { 'net.vpn': { action: 'WARN', messageKey: 'bank.warn.vpn' } },
      },
    });

    mockRaspPolicySection({
      currentPolicy: policy,
      table: buildRaspLocaleTable({
        locales: {
          en: { 'bank.warn.rooted': 'Rooted', 'bank.warn.vpn': 'VPN' },
          hi: { 'bank.warn.rooted': 'रूटेड' },
        },
      }),
    });

    await openMessages();

    expect(
      await screen.findByText(
        akMT('rasp.policy.messages.preview.locale', { locale: 'hi', count: 1 })
      )
    ).toBeInTheDocument();

    expect(
      screen.getByText(akMT('rasp.policy.messages.preview.locale', { locale: 'en', count: 0 }))
    ).toBeInTheDocument();

    expect(tile(akMT('rasp.policy.messages.tiles.missing'))).toHaveTextContent('1');

    expect(tile(akMT('rasp.policy.messages.tiles.keys'))).toHaveTextContent(
      akMT('rasp.policy.messages.tiles.referenced', { count: 2 })
    );
  });

  it('names the safe fallback a device shows for a key with no text', async () => {
    mockRaspPolicySection();

    await openMessages();

    expect(screen.getByText(akMT('rasp.policy.messages.fallback.body'))).toBeInTheDocument();
    expect(await screen.findByText(akMT('rasp.policy.messages.emptyTitle'))).toBeInTheDocument();
  });

  it('saves a text for the app in the address, then reads the table again', async () => {
    const app = buildRaspAppRow();
    const entry = buildRaspMessageEntry({ appId: app.appId });
    let reads = 0;

    mockRaspPolicySection({ apps: [buildRaspAppRow(), app] });

    server.use(
      http.get(RASP_POLICY_URLS.messages, () => {
        reads += 1;

        return HttpResponse.json({ entries: [] });
      })
    );

    const saves = captureRaspWrite('put', RASP_POLICY_URLS.messages, () =>
      HttpResponse.json({ entry })
    );

    await openMessages(`${MESSAGES}?app=${app.appId}`);
    await waitFor(() => expect(reads).toBe(1));

    await userEvent.type(screen.getByLabelText(akMT('rasp.policy.messages.add.key')), entry.key);
    await userEvent.type(screen.getByLabelText(akMT('rasp.policy.messages.add.text')), entry.text);

    await userEvent.click(
      screen.getByRole('button', { name: akMT('rasp.policy.messages.add.save') })
    );

    await waitFor(() => expect(reads).toBe(2));

    expect(saves[0].url).toContain(`/apps/${app.appId}/messages`);
    expect(saves[0].body).toEqual({ language: 'en', key: entry.key, text: entry.text });
    expect(screen.getByLabelText(akMT('rasp.policy.messages.add.key'))).toHaveValue('');
  });

  it('will not send a key outside the device contract', async () => {
    mockRaspPolicySection();

    await openMessages();

    await userEvent.type(screen.getByLabelText(akMT('rasp.policy.messages.add.key')), 'Bank Warn');
    await userEvent.type(screen.getByLabelText(akMT('rasp.policy.messages.add.text')), 'Text');

    expect(
      screen.getByRole('button', { name: akMT('rasp.policy.messages.add.save') })
    ).toBeDisabled();
  });

  it('quotes a refused save', async () => {
    const entry = buildRaspMessageEntry();

    mockRaspPolicySection();

    server.use(
      http.put(RASP_POLICY_URLS.messages, () =>
        raspRefusal(400, 'message_text_too_long', 'the text crosses the budget')
      )
    );

    await openMessages();

    await userEvent.type(screen.getByLabelText(akMT('rasp.policy.messages.add.key')), entry.key);
    await userEvent.type(screen.getByLabelText(akMT('rasp.policy.messages.add.text')), entry.text);

    await userEvent.click(
      screen.getByRole('button', { name: akMT('rasp.policy.messages.add.save') })
    );

    expect(
      await screen.findByText(
        akMT('rasp.policy.messages.add.refused', {
          refusal: 'message_text_too_long — the text crosses the budget',
        })
      )
    ).toBeInTheDocument();
  });

  it('deletes one language of a key', async () => {
    const app = buildRaspAppRow();
    const entry = buildRaspMessageEntry({ appId: app.appId, language: 'hi' });

    mockRaspPolicySection({ apps: [app], messages: [entry] });

    const deletes = captureRaspWrite('delete', RASP_POLICY_URLS.message, () =>
      HttpResponse.json({ ok: true })
    );

    await openMessages();

    await userEvent.click(
      await screen.findByRole('button', {
        name: akMT('rasp.policy.messages.deleteText', { language: 'hi', key: entry.key }),
      })
    );

    await waitFor(() => expect(deletes).toHaveLength(1));
    expect(deletes[0].url).toContain(`/apps/${app.appId}/messages/hi/${entry.key}`);
  });

  it('quotes a refused deletion', async () => {
    const entry = buildRaspMessageEntry();

    mockRaspPolicySection({ messages: [entry] });

    server.use(http.delete(RASP_POLICY_URLS.message, () => raspRefusal(403, 'scope_missing')));

    await openMessages();

    await userEvent.click(
      await screen.findByRole('button', {
        name: akMT('rasp.policy.messages.deleteText', { language: 'en', key: entry.key }),
      })
    );

    expect(await screen.findByText('scope_missing')).toBeInTheDocument();
  });

  it('narrows the table to the keys that match and the keys missing a text', async () => {
    const complete = ['en', 'hi', 'de'].map((language) =>
      buildRaspMessageEntry({ key: 'bank.warn.call', language })
    );

    const partial = buildRaspMessageEntry({ key: 'bank.warn.vpn' });

    mockRaspPolicySection({ messages: [...complete, partial] });

    await openMessages();
    await screen.findByText('bank.warn.call');

    await userEvent.click(
      screen.getByRole('checkbox', { name: akMT('rasp.policy.messages.onlyMissing') })
    );

    expect(screen.queryByText('bank.warn.call')).not.toBeInTheDocument();
    expect(screen.getByText('bank.warn.vpn')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(akMT('rasp.policy.messages.filterLabel')), 'zzz');

    expect(screen.getByText(akMT('rasp.policy.messages.noMatch'))).toBeInTheDocument();
  });

  it('offers neither saving nor deleting to a member without policy:write', async () => {
    const entry = buildRaspMessageEntry();

    mockRaspMe({ scopes: ['apps:read'] });
    mockRaspPolicySection({ messages: [entry] });

    await openMessages();
    await screen.findByText(entry.key);

    expect(
      screen.queryByRole('heading', { name: akMT('rasp.policy.messages.add.title') })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', {
        name: akMT('rasp.policy.messages.deleteText', { language: 'en', key: entry.key }),
      })
    ).not.toBeInTheDocument();
  });

  it('quotes a refused table, and says what it cannot count', async () => {
    mockRaspPolicySection();

    server.use(
      http.get(RASP_POLICY_URLS.messages, () => raspRefusal(404, 'app_not_found')),
      http.get(RASP_POLICY_URLS.messagesTable, () =>
        raspRefusal(400, 'message_table_too_large', 'over the budget of 512')
      )
    );

    await openMessages();

    expect(await screen.findByText('404 app_not_found')).toBeInTheDocument();

    expect(
      await screen.findByText('400 message_table_too_large over the budget of 512')
    ).toBeInTheDocument();

    expect(tile(akMT('rasp.policy.messages.tiles.missing'))).toHaveTextContent(
      akMT('rasp.common.unknown')
    );
  });
});
