import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment, useState } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  SERVICE_ACCOUNT_TYPE,
  ServiceAccountEndpoints,
  type ApiServiceAccount,
} from '@irene/api/services/service-account';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { ProjectEndpoints } from '@irene/api/services/project';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';
import { AkToaster } from '@irene/ui/ak-toaster';

import {
  buildOrganization,
  buildOrganizationMe,
  buildOrganizationProject,
  buildProject,
  buildSession,
} from '@tests/factories';

import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { NO_SCOPES } from '../scopes';
import { SelectedProjectSection } from './selected-project';

const ACCOUNT_ID = 9;

const ANDROID = buildOrganizationProject({ id: 11, package_name: 'com.example.app', platform: 0 });
const APPLE = buildOrganizationProject({ id: 12, package_name: 'com.example.ios', platform: 1 });

/** An account reaching every project, or only the ones chosen for it. */
const buildAccount = (overrides: Partial<ApiServiceAccount> = {}): ApiServiceAccount => ({
  id: ACCOUNT_ID,
  name: 'CI uploads',
  description: 'Used by the build',
  access_key_id: 'AKIAEXAMPLE',
  expiry: null,
  is_expired: false,
  is_active: true,
  all_projects: true,
  service_account_type: SERVICE_ACCOUNT_TYPE.user,
  created_on: '2026-01-01T00:00:00Z',
  updated_on: '2026-01-02T00:00:00Z',
  created_by_user: 3,
  updated_by_user: null,
  ...NO_SCOPES,
  ...overrides,
});

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

/** A page holding the rows it is given. */
const pageOf = (results: unknown[], count = results.length) => ({
  count,
  next: null,
  previous: null,
  results,
});

/** Answers the places projects hold on the account. */
const withProjectsOnAccount = (
  places: Array<{ id: number; project: number }>,
  count = places.length
) =>
  server.use(
    http.get(`*/${ServiceAccountEndpoints.projects(ACCOUNT_ID)}`, () =>
      HttpResponse.json(pageOf(places, count))
    )
  );

/** The section as the details screen drives it, holding whether it is open. */
function ProjectSection({ account }: Readonly<{ account: ApiServiceAccount }>) {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <Fragment>
      <SelectedProjectSection
        serviceAccount={account}
        isEditing={isEditing}
        onEdit={() => setIsEditing(true)}
        onClose={() => setIsEditing(false)}
      />

      <AkToaster />
    </Fragment>
  );
}

/** Opens the section and waits for the router to draw it. */
const openSection = async (account = buildAccount()) => {
  const user = userEvent.setup();

  renderAtAddress(
    <ProjectSection account={account} />,
    `/dashboard/organization/settings/service-account/${ACCOUNT_ID}`
  );

  await waitFor(() => expect(markerFor('service-account-projects')).not.toBeNull());

  return user;
};

/** Opens the section for changes. */
const startEditing = async (account = buildAccount()) => {
  const user = await openSection(account);

  await user.click(markerFor('service-account-projects-edit') as HTMLElement);

  await waitFor(() => expect(markerFor('service-account-projects-footer')).not.toBeNull());

  return user;
};

/** Switches the access from every project to the ones chosen here. */
const chooseSpecificProjects = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(markerFor('service-account-project-access') as HTMLElement);

  await user.click(
    await screen.findByRole('option', { name: akMT('serviceAccountModule.forSpecificProjects') })
  );
};

/** Adds a project to the account through the picker. */
const addThroughPicker = async (user: ReturnType<typeof userEvent.setup>, attribute: string) => {
  await user.click(document.querySelector(`[${attribute}]`) as HTMLElement);

  await waitFor(() => expect(markerFor('add-project-drawer')).not.toBeNull());

  await user.click(
    (await waitFor(() => {
      const box = document.querySelector(`[data-test-add-project-checkbox="${ANDROID.id}"]`);

      expect(box).not.toBeNull();

      return box;
    })) as HTMLElement
  );

  await user.click(markerFor('add-project-confirm') as HTMLElement);

  await waitFor(() => expect(markerFor('add-project-drawer')).toBeNull());
};

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession());

  organizationStore
    .getState()
    .select(buildOrganization(), buildOrganizationMe({ is_owner: true, is_admin: true }));

  server.use(
    http.get(`*/${OrganizationEndpoints.projects('*')}`, () =>
      HttpResponse.json(pageOf([ANDROID, APPLE]))
    ),

    http.get(`*/${ProjectEndpoints.detail(ANDROID.id)}`, () =>
      HttpResponse.json(buildProject({ id: ANDROID.id, package_name: ANDROID.package_name }))
    ),

    http.get(`*/${ProjectEndpoints.detail(APPLE.id)}`, () =>
      HttpResponse.json(
        buildProject({ id: APPLE.id, package_name: APPLE.package_name, platform: 1 })
      )
    )
  );

  withProjectsOnAccount([]);
});

describe('what the section says an account reaches', () => {
  it('names the access and draws no list for an account reaching everything', async () => {
    await openSection();

    expect(markerFor('service-account-project-access-value')).toHaveTextContent(
      akMT('allProjects')
    );

    expect(markerFor('service-account-project-list')).toBeNull();
  });

  it('lists the projects of an account reaching only the ones chosen for it', async () => {
    withProjectsOnAccount([{ id: 101, project: ANDROID.id }]);

    await openSection(buildAccount({ all_projects: false }));

    expect(await screen.findByText(ANDROID.package_name)).toBeInTheDocument();
    expect(markerFor('service-account-add-project')).toBeNull();
    expect(markerFor(`service-account-remove-project="${ANDROID.id}"`)).toBeNull();
  });

  it('says so where such an account reaches nothing yet', async () => {
    await openSection(buildAccount({ all_projects: false }));

    expect(
      await screen.findByText(akMT('serviceAccountModule.emptyProjectListTitle'))
    ).toBeInTheDocument();

    expect(markerFor('service-account-add-project-empty')).toBeNull();
  });

  it('reads the pages of a list longer than one page holds', async () => {
    const offsets: Array<string | null> = [];

    server.use(
      http.get(`*/${ServiceAccountEndpoints.projects(ACCOUNT_ID)}`, ({ request }) => {
        offsets.push(new URL(request.url).searchParams.get('offset'));

        return HttpResponse.json(pageOf([{ id: 101, project: ANDROID.id }], 12));
      })
    );

    const user = await openSection(buildAccount({ all_projects: false }));

    await user.click(await screen.findByRole('button', { name: akMT('next') }));

    await waitFor(() => expect(offsets).toContain('5'));
  });
});

describe('changing which projects an account reaches', () => {
  it('asks for an update first when the access is narrowed', async () => {
    const user = await startEditing();

    await chooseSpecificProjects(user);

    expect(
      await screen.findByText(akMT('serviceAccountModule.forceUpdateToManageProjectsNote'))
    ).toBeInTheDocument();

    expect(markerFor('service-account-add-project-empty')).not.toBeNull();
  });

  it('shows a project chosen in this sitting before anything is written', async () => {
    const user = await startEditing(buildAccount({ all_projects: false }));

    await waitFor(() => expect(markerFor('service-account-add-project-empty')).not.toBeNull());

    await addThroughPicker(user, 'data-test-service-account-add-project-empty');

    expect(await screen.findByText(ANDROID.package_name)).toBeInTheDocument();
  });

  it('simply drops a project that was only chosen here', async () => {
    const user = await startEditing(buildAccount({ all_projects: false }));

    await waitFor(() => expect(markerFor('service-account-add-project-empty')).not.toBeNull());

    await addThroughPicker(user, 'data-test-service-account-add-project-empty');

    await user.click(await screen.findByLabelText(`${akMT('remove')} ${ANDROID.package_name}`));

    await waitFor(() => expect(screen.queryByText(ANDROID.package_name)).not.toBeInTheDocument());
  });

  it('leaves the section as it was on the control that closes it', async () => {
    const user = await startEditing();

    await chooseSpecificProjects(user);

    await user.click(markerFor('service-account-projects-cancel') as HTMLElement);

    await waitFor(() => expect(markerFor('service-account-projects-footer')).toBeNull());

    expect(markerFor('service-account-project-access-value')).toHaveTextContent(
      akMT('allProjects')
    );
  });
});

describe('saving the change', () => {
  /** Answers the account and the places projects hold on it. */
  const withAccountWrites = ({ addStatus = 200 } = {}) => {
    const sent: Array<Record<string, unknown>> = [];

    server.use(
      http.put(`*/${ServiceAccountEndpoints.detail(ACCOUNT_ID)}`, async ({ request }) => {
        sent.push((await request.json()) as Record<string, unknown>);

        return HttpResponse.json(buildAccount({ all_projects: false }));
      }),

      http.post(`*/${ServiceAccountEndpoints.projects(ACCOUNT_ID)}`, () =>
        addStatus === 200
          ? HttpResponse.json({ id: 101, project: ANDROID.id })
          : HttpResponse.json({ detail: 'refused' }, { status: addStatus })
      )
    );

    return sent;
  };

  it('writes the narrowed access and the projects chosen with it', async () => {
    const sent = withAccountWrites();

    const user = await startEditing();

    await chooseSpecificProjects(user);

    await addThroughPicker(user, 'data-test-service-account-add-project-empty');

    await user.click(markerFor('service-account-projects-save') as HTMLElement);

    expect(
      await screen.findByText(akMT('serviceAccountModule.editSuccessMsg'))
    ).toBeInTheDocument();

    expect(sent[0]).toMatchObject({ all_projects: false });
  });

  it('keeps a project the endpoint refused chosen, and says how many', async () => {
    withAccountWrites({ addStatus: 400 });

    const user = await startEditing();

    await chooseSpecificProjects(user);

    await addThroughPicker(user, 'data-test-service-account-add-project-empty');

    await user.click(markerFor('service-account-projects-save') as HTMLElement);

    expect(
      await screen.findByText(akMT('serviceAccountModule.addProjectsFailedMsg', { count: 1 }))
    ).toBeInTheDocument();

    expect(markerFor('service-account-projects-footer')).not.toBeNull();
  });

  it('reports the reason the access could not be narrowed', async () => {
    server.use(
      http.put(`*/${ServiceAccountEndpoints.detail(ACCOUNT_ID)}`, () =>
        HttpResponse.json({ detail: 'the account is withdrawn' }, { status: 400 })
      )
    );

    const user = await startEditing();

    await chooseSpecificProjects(user);

    await user.click(markerFor('service-account-projects-save') as HTMLElement);

    expect(await screen.findByText('the account is withdrawn')).toBeInTheDocument();
  });
});

describe('taking a project off an account that already has it', () => {
  /** Opens the question asked before the project is taken off. */
  const askToRemove = async () => {
    withProjectsOnAccount([{ id: 101, project: ANDROID.id }]);

    const user = await startEditing(buildAccount({ all_projects: false }));

    await user.click(await screen.findByLabelText(`${akMT('remove')} ${ANDROID.package_name}`));

    await waitFor(() =>
      expect(markerFor('service-account-remove-project-question')).not.toBeNull()
    );

    return user;
  };

  it('names the project in the question', async () => {
    await askToRemove();

    expect(markerFor('service-account-remove-project-question')).toHaveTextContent(
      ANDROID.package_name
    );
  });

  it('reports the project it took off', async () => {
    server.use(
      http.delete(`*/${ServiceAccountEndpoints.project(101)}`, () =>
        HttpResponse.json({}, { status: 204 })
      )
    );

    const user = await askToRemove();

    await user.click(markerFor('service-account-confirm-drawer-confirm') as HTMLElement);

    expect(
      await screen.findByText(akMT('serviceAccountModule.removeProjectSuccessMsg'))
    ).toBeInTheDocument();
  });

  it('reports the reason the project could not be taken off', async () => {
    server.use(
      http.delete(`*/${ServiceAccountEndpoints.project(101)}`, () =>
        HttpResponse.json({ detail: 'the project is in use' }, { status: 400 })
      )
    );

    const user = await askToRemove();

    await user.click(markerFor('service-account-confirm-drawer-confirm') as HTMLElement);

    expect(await screen.findByText('the project is in use')).toBeInTheDocument();
  });

  it('leaves the project where it is on the control that steps back', async () => {
    const user = await askToRemove();

    await user.click(markerFor('service-account-confirm-drawer-cancel') as HTMLElement);

    await waitFor(() => expect(markerFor('service-account-remove-project-question')).toBeNull());
  });
});
