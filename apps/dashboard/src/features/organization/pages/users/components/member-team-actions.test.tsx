import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment, type ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';
import { AkToaster } from '@irene/ui/ak-toaster';

import {
  buildOrganization,
  buildOrganizationMe,
  buildOrganizationTeam,
  buildSession,
} from '@tests/factories';

import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { AddMemberToTeam, RemoveMemberFromTeam } from './member-team-actions';

const USERS_ADDRESS = '/dashboard/organization/users';

const TEAM = buildOrganizationTeam({ id: 13, name: 'Platform' });

const MEMBER_ID = 7;

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

/** The path a place in a team is added to and taken out of. */
const MEMBERSHIP_PATH = `*/${OrganizationEndpoints.teamMember('*', TEAM.id, MEMBER_ID)}`;

/** Opens the control and waits for the router to draw it. */
const openAction = async (action: ReactNode, marker: string) => {
  const user = userEvent.setup();

  renderAtAddress(
    <Fragment>
      {action}

      <AkToaster />
    </Fragment>,
    USERS_ADDRESS
  );

  await waitFor(() => expect(markerFor(marker)).not.toBeNull());

  return user;
};

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession());

  organizationStore
    .getState()
    .select(buildOrganization({ id: 42 }), buildOrganizationMe({ is_owner: true }));
});

describe('taking a member out of a team', () => {
  /** Opens the question asked before the member is taken out. */
  const askToRemove = async () => {
    const user = await openAction(
      <RemoveMemberFromTeam team={TEAM} userId={MEMBER_ID} />,
      'member-team-remove'
    );

    await user.click(markerFor('member-team-remove') as HTMLElement);

    await screen.findByText(akMT('confirmBox.removeUser'));

    return user;
  };

  it('reports the member it took out', async () => {
    server.use(http.delete(MEMBERSHIP_PATH, () => HttpResponse.json({}, { status: 204 })));

    const user = await askToRemove();

    await user.click(screen.getByRole('button', { name: akMT('remove') }));

    expect(await screen.findByText(akMT('teamMemberRemoved'))).toBeInTheDocument();
  });

  it('reports the reason the member could not be taken out', async () => {
    server.use(
      http.delete(MEMBERSHIP_PATH, () =>
        HttpResponse.json({ detail: 'the team needs one owner' }, { status: 400 })
      )
    );

    const user = await askToRemove();

    await user.click(screen.getByRole('button', { name: akMT('remove') }));

    expect(await screen.findByText('the team needs one owner')).toBeInTheDocument();
  });

  /* The endpoint said nothing about why, so the general apology stands in. */
  it('stands in a reason where the refusal carries none', async () => {
    server.use(http.delete(MEMBERSHIP_PATH, () => HttpResponse.error()));

    const user = await askToRemove();

    await user.click(screen.getByRole('button', { name: akMT('remove') }));

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });

  it('leaves the member in the team on the control that steps back', async () => {
    const user = await askToRemove();

    await user.click(screen.getByRole('button', { name: akMT('cancel') }));

    await waitFor(() =>
      expect(screen.queryByText(akMT('confirmBox.removeUser'))).not.toBeInTheDocument()
    );
  });
});

describe('putting a member into a team', () => {
  const openAdd = () =>
    openAction(<AddMemberToTeam team={TEAM} userId={MEMBER_ID} />, 'member-team-add');

  it('reports the member it put in', async () => {
    server.use(http.put(MEMBERSHIP_PATH, () => HttpResponse.json({}, { status: 201 })));

    const user = await openAdd();

    await user.click(markerFor('member-team-add') as HTMLElement);

    expect(await screen.findByText(akMT('teamMemberAdded'))).toBeInTheDocument();
  });

  it('stands a spinner in while the member is being put in', async () => {
    server.use(http.put(MEMBERSHIP_PATH, () => new Promise(() => {})));

    const user = await openAdd();

    await user.click(markerFor('member-team-add') as HTMLElement);

    expect(await screen.findByLabelText(akMT('loading'))).toBeInTheDocument();
  });

  it('reports the reason the member could not be put in', async () => {
    server.use(
      http.put(MEMBERSHIP_PATH, () =>
        HttpResponse.json({ detail: 'the team is full' }, { status: 400 })
      )
    );

    const user = await openAdd();

    await user.click(markerFor('member-team-add') as HTMLElement);

    expect(await screen.findByText('the team is full')).toBeInTheDocument();
  });

  /* The endpoint said nothing about why, so the general apology stands in. */
  it('stands in a reason where the refusal carries none', async () => {
    server.use(http.put(MEMBERSHIP_PATH, () => HttpResponse.error()));

    const user = await openAdd();

    await user.click(markerFor('member-team-add') as HTMLElement);

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });
});
