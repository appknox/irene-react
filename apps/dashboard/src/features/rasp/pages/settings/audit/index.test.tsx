import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { buildSession } from '@tests/factories';
import { buildRaspApproval, buildRaspAuditRow } from '@tests/factories/rasp-settings';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { mockRaspSettingsSection, RASP_SETTINGS_URLS } from '@tests/rasp/settings';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const AUDIT = '/dashboard/rasp/settings/audit';

const logRows = () =>
  within(screen.getByRole('table', { name: akMT('rasp.settings.audit.log.title') }))
    .getAllByRole('row')
    .slice(1);

/** Opens the audit log and waits for its panel. */
const openAudit = async () => {
  const rendered = await renderAtRoute(AUDIT);

  await screen.findByRole('heading', { level: 2, name: akMT('rasp.settings.audit.log.title') });

  return rendered;
};

describe('RaspAuditPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe({ scopes: ['audit:read', 'policy:write'] });
  });

  it('says the log is append-only', async () => {
    mockRaspSettingsSection();

    await openAudit();

    expect(screen.getByText(akMT('rasp.settings.audit.appendOnly'))).toBeInTheDocument();
  });

  describe('the audit log', () => {
    it('lists each entry with its actor, action, entity, reason and details', async () => {
      const entry = buildRaspAuditRow({
        action: 'wrap.refused',
        reason: 'license_expired',
        details: { platform: 'android' },
      });

      mockRaspSettingsSection({ audit: [entry] });

      await openAudit();

      await waitFor(() => expect(logRows()).toHaveLength(1));

      const [row] = logRows();

      expect(row).toHaveTextContent(entry.actorId?.slice(0, 12) ?? '');
      expect(row).toHaveTextContent('wrap.refused');
      expect(row).toHaveTextContent(`${entry.entityType}:${entry.entityId?.slice(0, 16)}`);
      expect(row).toHaveTextContent('license_expired');
      expect(row).toHaveTextContent('{"platform":"android"}');

      expect(
        within(row).getByText('wrap.refused').closest('[data-test-rasp-status-chip]')
      ).toHaveAttribute('data-test-rasp-status-chip', 'blocked');
    });

    it('reads the newest 200 entries', async () => {
      let limit: string | null = null;

      mockRaspSettingsSection();

      server.use(
        http.get(RASP_SETTINGS_URLS.audit, ({ request }) => {
          limit = new URL(request.url).searchParams.get('limit');

          return delay('infinite');
        })
      );

      await openAudit();

      await waitFor(() => expect(limit).toBe('200'));
      expect(document.querySelector('[data-test-rasp-loading-state]')).toBeInTheDocument();
    });

    it('narrows the loaded entries by action, and says how many it shows', async () => {
      const entries = [
        buildRaspAuditRow({ action: 'policy.published' }),
        buildRaspAuditRow({ action: 'approval.approved' }),
        buildRaspAuditRow({ action: 'policy.published' }),
      ];

      mockRaspSettingsSection({ audit: entries });

      await openAudit();
      await waitFor(() => expect(logRows()).toHaveLength(3));

      await userEvent.click(
        screen.getByRole('combobox', { name: akMT('rasp.settings.audit.log.action') })
      );

      await userEvent.click(await screen.findByRole('option', { name: 'approval.approved' }));

      await waitFor(() => expect(logRows()).toHaveLength(1));

      expect(
        screen.getByText(akMT('rasp.settings.audit.log.shown', { shown: '1', loaded: '3' }))
      ).toBeInTheDocument();
    });

    it('narrows by actor, and says when nothing matches', async () => {
      const entry = buildRaspAuditRow();

      mockRaspSettingsSection({ audit: [entry] });

      await openAudit();
      await waitFor(() => expect(logRows()).toHaveLength(1));

      await userEvent.type(
        screen.getByLabelText(akMT('rasp.settings.audit.log.actor')),
        'nobody-by-this-name'
      );

      expect(await screen.findByText(akMT('rasp.settings.audit.log.noMatch'))).toBeInTheDocument();
    });

    it('says when nothing has been decided yet', async () => {
      mockRaspSettingsSection({ audit: [] });

      await openAudit();

      expect(
        await screen.findByText(akMT('rasp.settings.audit.log.emptyTitle'))
      ).toBeInTheDocument();
    });

    it('quotes a refused read', async () => {
      mockRaspSettingsSection();

      server.use(
        http.get(RASP_SETTINGS_URLS.audit, () =>
          raspRefusal(403, 'scope_missing', 'audit:read is required.')
        )
      );

      await openAudit();

      expect(await screen.findByText(/scope_missing audit:read is required\./)).toBeInTheDocument();
    });
  });

  describe('the four-eyes record', () => {
    it('lists every approval, newest first, with who requested and who decided', async () => {
      const pending = buildRaspApproval({ requestedAt: '2026-12-17T10:15:00Z' });

      const decided = buildRaspApproval({
        state: 'approved',
        decidedBy: 'operator-b',
        requestedAt: '2026-12-10T14:02:00Z',
        decidedAt: '2026-12-10T14:09:00Z',
      });

      mockRaspSettingsSection({ approvals: { pending: [pending], decided: [decided] } });

      await openAudit();

      const table = await screen.findByRole('table', {
        name: akMT('rasp.settings.audit.approvals.caption'),
      });

      await waitFor(() => expect(within(table).getAllByRole('row')).toHaveLength(3));

      const [, first, second] = within(table).getAllByRole('row');

      expect(first).toHaveTextContent(pending.requestedBy);
      expect(first).toHaveTextContent(akMT('rasp.settings.audit.approvals.notYet'));
      expect(second).toHaveTextContent(decided.requestedBy);
      expect(second).toHaveTextContent('operator-b');
    });

    it('says when no approval was requested yet', async () => {
      mockRaspSettingsSection();

      await openAudit();

      expect(
        await screen.findByText(akMT('rasp.settings.audit.approvals.emptyTitle'))
      ).toBeInTheDocument();
    });

    it('quotes a refused read of the approvals', async () => {
      mockRaspSettingsSection();

      server.use(http.get(RASP_SETTINGS_URLS.approvals, () => raspRefusal(403, 'scope_missing')));

      await openAudit();

      expect(await screen.findByText('403 scope_missing')).toBeInTheDocument();
    });

    it('is left out for a member without policy:write, who cannot read the approvals', async () => {
      mockRaspMe({ scopes: ['audit:read'] });
      mockRaspSettingsSection();

      await openAudit();
      await waitFor(() => expect(logRows()).toHaveLength(1));

      expect(
        screen.queryByRole('heading', { name: akMT('rasp.settings.audit.approvals.title') })
      ).not.toBeInTheDocument();
    });
  });
});
