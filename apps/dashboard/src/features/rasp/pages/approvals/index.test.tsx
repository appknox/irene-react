import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { buildSession } from '@tests/factories';
import { buildRaspApproval, buildRaspDecidedApproval } from '@tests/factories/rasp-approvals';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { captureRaspWrite, mockRaspPolicySection, RASP_POLICY_URLS } from '@tests/rasp/policy';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

import { raspApprovalSummary } from './utils';

const APPROVALS = '/dashboard/rasp/approvals';
const WRITER = ['apps:read', 'policy:read', 'policy:write'];

const request = (approval: { id: string }) => {
  const row = document.querySelector<HTMLElement>(`[data-test-rasp-approval="${approval.id}"]`);

  if (!row) {
    throw new Error(`The request ${approval.id} is not on screen.`);
  }

  return within(row);
};

const tile = (label: string) => {
  const tiles = document.querySelector<HTMLElement>('[data-test-rasp-stat-tiles]');

  if (!tiles) {
    throw new Error('The key figures are not on screen.');
  }

  return within(tiles).getByText(label).closest<HTMLElement>('[data-test-rasp-stat-tile]');
};

/** Opens the inbox and waits for the requests to be read. */
const openApprovals = async () => {
  await renderAtRoute(APPROVALS);

  await screen.findByRole('heading', { level: 1, name: akMT('rasp.approvals.title') });
};

describe('RaspApprovalsPage', () => {
  let subject: string;

  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    subject = mockRaspMe({ scopes: WRITER }).subject;
  });

  it('states the four-eyes law, and that deciding never suspends protection on a device', async () => {
    mockRaspPolicySection();

    await openApprovals();

    expect(screen.getByText(akMT('rasp.approvals.law'))).toBeInTheDocument();
    expect(document.querySelector('[data-test-rasp-freshness]')).not.toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  });

  it('disables approving the member’s own request, and says why', async () => {
    const own = buildRaspApproval({ requestedBy: subject });
    const other = buildRaspApproval();

    mockRaspPolicySection({ pending: [own, other] });

    await openApprovals();
    await screen.findByText(raspApprovalSummary(own.payload));

    await waitFor(() =>
      expect(
        request(own).getByRole('button', { name: akMT('rasp.approvals.approve') })
      ).toBeDisabled()
    );

    expect(request(own).getByText(akMT('rasp.approvals.ownRequest'))).toBeInTheDocument();
    expect(request(own).getByText(akMT('rasp.approvals.you'))).toBeInTheDocument();

    expect(
      request(other).getByRole('button', { name: akMT('rasp.approvals.approve') })
    ).toBeEnabled();

    expect(request(other).queryByText(akMT('rasp.approvals.ownRequest'))).not.toBeInTheDocument();

    expect(tile(akMT('rasp.approvals.tiles.own'))).toHaveTextContent('1');
    expect(tile(akMT('rasp.approvals.tiles.canDecide'))).toHaveTextContent('1');
  });

  it('approves another operator’s request, then reads the inbox again', async () => {
    const other = buildRaspApproval();
    let reads = 0;

    mockRaspPolicySection();

    server.use(
      http.get(RASP_POLICY_URLS.approvals, () => {
        reads += 1;

        return HttpResponse.json({ pending: [other], decided: [] });
      })
    );

    const decisions = captureRaspWrite('post', RASP_POLICY_URLS.approvalDecide, () =>
      HttpResponse.json({
        approval: { ...other, state: 'approved' },
        executed: { policy: { appId: other.payload.appId, version: 2, rolloutPercent: 100 } },
      })
    );

    await openApprovals();
    await screen.findByText(raspApprovalSummary(other.payload));

    const approve = request(other).getByRole('button', { name: akMT('rasp.approvals.approve') });

    await waitFor(() => expect(approve).toBeEnabled());
    await userEvent.click(approve);

    await waitFor(() => expect(reads).toBe(2));
    expect(decisions[0].url).toContain(`/approvals/${other.id}/decide`);
    expect(decisions[0].body).toEqual({ approve: true });
  });

  it('refuses a request', async () => {
    const other = buildRaspApproval();

    mockRaspPolicySection({ pending: [other] });

    const decisions = captureRaspWrite('post', RASP_POLICY_URLS.approvalDecide, () =>
      HttpResponse.json({ approval: { ...other, state: 'refused' }, executed: null })
    );

    await openApprovals();
    await screen.findByText(raspApprovalSummary(other.payload));

    const refuse = request(other).getByRole('button', { name: akMT('rasp.approvals.refuse') });

    await waitFor(() => expect(refuse).toBeEnabled());
    await userEvent.click(refuse);

    await waitFor(() => expect(decisions).toHaveLength(1));
    expect(decisions[0].body).toEqual({ approve: false });
  });

  it('quotes rasp-api’s refusal of a decision', async () => {
    const other = buildRaspApproval();

    mockRaspPolicySection({ pending: [other] });

    server.use(
      http.post(RASP_POLICY_URLS.approvalDecide, () =>
        raspRefusal(
          403,
          'approval_foureyes',
          'the human that requested the action cannot approve it'
        )
      )
    );

    await openApprovals();
    await screen.findByText(raspApprovalSummary(other.payload));

    const approve = request(other).getByRole('button', { name: akMT('rasp.approvals.approve') });

    await waitFor(() => expect(approve).toBeEnabled());
    await userEvent.click(approve);

    expect(
      await screen.findByText(
        'approval_foureyes — the human that requested the action cannot approve it'
      )
    ).toBeInTheDocument();
  });

  it('says a kill switch blocks a version and leaves protection on the device', async () => {
    const killSwitch = buildRaspApproval({
      action: 'kill_switch.block',
      payload: { appId: 'com.example.wallet', blockedVersions: ['8.3.1'] },
    });

    mockRaspPolicySection({ pending: [killSwitch] });

    await openApprovals();

    expect(await screen.findByText(akMT('rasp.approvals.killSwitchNote'))).toBeInTheDocument();

    expect(
      request(killSwitch).getByText(akMT('rasp.approvals.actions.killSwitchBlock'))
    ).toBeInTheDocument();
  });

  it('narrows the pending requests by action, requester and app', async () => {
    const publish = buildRaspApproval();
    const revoke = buildRaspApproval({ action: 'install.revoke', requestedBy: subject });

    mockRaspPolicySection({ pending: [publish, revoke] });

    await openApprovals();
    await screen.findByText(raspApprovalSummary(publish.payload));

    await userEvent.click(
      screen.getByRole('combobox', { name: akMT('rasp.approvals.filters.action') })
    );

    await userEvent.click(
      await screen.findByRole('option', { name: akMT('rasp.approvals.actions.installRevoke') })
    );

    expect(screen.queryByText(raspApprovalSummary(publish.payload))).not.toBeInTheDocument();
    expect(screen.getByText(raspApprovalSummary(revoke.payload))).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('combobox', { name: akMT('rasp.approvals.filters.requester') })
    );

    await userEvent.click(
      await screen.findByRole('option', { name: akMT('rasp.approvals.filters.anyone') })
    );

    await userEvent.type(screen.getByLabelText(akMT('rasp.approvals.filters.app')), '!none!');

    expect(screen.getByText(akMT('rasp.approvals.pending.noMatch'))).toBeInTheDocument();
  });

  it('keeps the decided requests, with who asked, who decided and how', async () => {
    const approved = buildRaspDecidedApproval({ state: 'approved' });
    const refused = buildRaspDecidedApproval({ state: 'refused' });

    mockRaspPolicySection({ decided: [approved, refused] });

    await openApprovals();

    const table = await screen.findByRole('table', {
      name: akMT('rasp.approvals.decided.caption'),
    });

    expect(within(table).getByText('approved')).toBeInTheDocument();
    expect(within(table).getByText('refused')).toBeInTheDocument();
    expect(within(table).getAllByTitle(approved.decidedBy)).toHaveLength(1);

    expect(tile(akMT('rasp.approvals.tiles.decided'))).toHaveTextContent(
      akMT('rasp.approvals.tiles.decidedHint', { approved: 1, refused: 1 })
    );
  });

  it('says when nothing waits and nothing was decided', async () => {
    mockRaspPolicySection();

    await openApprovals();

    expect(await screen.findByText(akMT('rasp.approvals.pending.emptyTitle'))).toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.approvals.decided.emptyTitle'))).toBeInTheDocument();
  });

  it('tells a member without policy:write, and quotes the refusal', async () => {
    mockRaspMe({ scopes: ['apps:read'] });
    mockRaspPolicySection();

    server.use(http.get(RASP_POLICY_URLS.approvals, () => raspRefusal(403, 'scope_missing')));

    await openApprovals();

    expect(await screen.findByText(akMT('rasp.approvals.notAllowed'))).toBeInTheDocument();
    expect(await screen.findByText('403 scope_missing')).toBeInTheDocument();
  });
});
