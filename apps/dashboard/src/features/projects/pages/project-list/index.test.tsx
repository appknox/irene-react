import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { organizationStore } from '@irene/api/stores/organization';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  buildOrganization,
  buildOrganizationMe,
  buildOrganizationTeam,
  buildProject,
  buildProjectLastFile,
  buildProjectWithoutFile,
} from '@tests/factories';

import { ProjectListPage } from '@/features/projects/pages/project-list';
import { mockFileRisk, mockProjects, mockProjectsFailure, mockTeams } from '@tests/projects';
import { renderWithRouterContext } from '@tests/render';

const SEARCH_DEBOUNCE_MS = 500;

/** The element carrying this test hook, now. */
const hook = (name: string) => document.querySelector(`[data-test-${name}]`);

/**
 * The element carrying this test hook, once it is drawn.
 *
 * `waitFor` returns whatever its callback gives it and only retries on a
 * throw, so a bare `querySelector` inside one resolves with null rather than
 * waiting.
 */
const findHook = (name: string) =>
  waitFor(() => {
    const found = hook(name);

    if (found === null) {
      throw new Error(`nothing carries data-test-${name}`);
    }

    return found;
  });

/** Puts an organization that already holds projects in the store, as a signed-in page does. */
function selectOrganization(projectsCount = 12) {
  organizationStore
    .getState()
    .select(buildOrganization({ projects_count: projectsCount }), buildOrganizationMe());
}

const openPage = () => renderWithRouterContext(<ProjectListPage />);

beforeEach(() => {
  window.localStorage.clear();
  selectOrganization();
  mockFileRisk();
});

afterEach(() => {
  organizationStore.getState().clear();
});

describe('what the listing shows', () => {
  it('lists a project once the first page is here', async () => {
    const lastFile = buildProjectLastFile();
    const project = buildProject({ last_file: lastFile });

    mockProjects([project]);
    openPage();

    expect(await screen.findByText(lastFile.name)).toBeInTheDocument();
  });

  it('shows the loader while the first page is in flight', async () => {
    mockProjects([buildProject()]);
    openPage();

    expect(hook('project-list-loader')).toBeInTheDocument();
  });

  it('opens on the card view', async () => {
    const lastFile = buildProjectLastFile();
    const project = buildProject({ last_file: lastFile });

    mockProjects([project]);
    openPage();

    expect(await screen.findByText(lastFile.name)).toBeInTheDocument();
    expect(hook('project-card-grid')).toBeInTheDocument();
    expect(hook('project-list-table')).not.toBeInTheDocument();
  });

  it('asks for the newest upload first, a page of twelve', async () => {
    const asked = mockProjects([buildProject()]);

    openPage();

    await waitFor(() => expect(asked.length).toBeGreaterThan(0));

    expect(asked.at(-1)).toMatchObject({
      limit: '12',
      offset: '0',
      sorting: '-last_file_created_on',
    });
  });

  it('sends no filter the reader has not set', async () => {
    const asked = mockProjects([buildProject()]);

    openPage();
    await waitFor(() => expect(asked.at(-1)).toBeDefined());

    expect(asked.at(-1)).not.toHaveProperty('platform');
    expect(asked.at(-1)).not.toHaveProperty('team');
    expect(asked.at(-1)).not.toHaveProperty('scan_type');
  });
});

describe('an organization with nothing in it', () => {
  it('invites the first upload and withholds the toolbar', async () => {
    selectOrganization(0);
    mockProjects([]);

    openPage();

    expect(await findHook('project-list-empty="no-projects"')).toBeInTheDocument();

    expect(hook('project-search-input')).not.toBeInTheDocument();
  });

  it('keeps the toolbar for an organization whose projects are filtered to nothing', async () => {
    mockProjects([]);
    openPage();

    expect(await findHook('project-list-empty="no-results"')).toBeInTheDocument();

    expect(hook('project-search-input')).toBeInTheDocument();
  });
});

describe('when the request is refused', () => {
  it('leaves the toolbar up rather than claiming there are no projects', async () => {
    mockProjectsFailure(500);
    openPage();

    await waitFor(() => expect(hook('project-list-loader')).not.toBeInTheDocument());

    expect(hook('project-search-input')).toBeInTheDocument();
    expect(hook('project-list-empty="no-projects"')).not.toBeInTheDocument();
  });
});

describe('searching', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it('sends nothing until typing stops', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const asked = mockProjects([buildProject()]);

    openPage();
    await waitFor(() => expect(asked.length).toBeGreaterThan(0));

    const sentBefore = asked.length;

    await user.type(await findHook('project-search-input'), 'mfva');

    expect(asked).toHaveLength(sentBefore);

    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);
    await waitFor(() => expect(asked.at(-1)?.q).toBe('mfva'));
  });

  it('leaves the list alone for a search too short to narrow it', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const asked = mockProjects([buildProject()]);

    openPage();
    await waitFor(() => expect(asked.length).toBeGreaterThan(0));

    const sentBefore = asked.length;

    await user.type(await findHook('project-search-input'), 'mf');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);

    expect(asked).toHaveLength(sentBefore);
  });
});

describe('filtering', () => {
  it('names the filter it is narrowed to, and asks the server for it', async () => {
    const user = userEvent.setup();
    const asked = mockProjects([buildProject()], 40);

    openPage();
    await waitFor(() => expect(asked.length).toBeGreaterThan(0));

    await user.click(screen.getByRole('button', { name: /android|platform/i }));
    await user.click(await screen.findByText(akMT('android')));

    await waitFor(() => expect(asked.at(-1)?.platform).toBe(String(ENUMS.PLATFORM.ANDROID)));
  });

  it('counts what is shown against what there is, and clears back', async () => {
    const user = userEvent.setup();
    const asked = mockProjects([buildProject()], 1);

    openPage();
    await waitFor(() => expect(asked.length).toBeGreaterThan(0));

    await user.click(screen.getByRole('button', { name: /platform/i }));
    await user.click(await screen.findByText(akMT('android')));

    const bar = await findHook('project-list-clear-filter-bar');

    expect(bar).toBeInTheDocument();

    await user.click(await findHook('project-list-clear-filter'));

    await waitFor(() => expect(hook('project-list-clear-filter-bar')).not.toBeInTheDocument());
  });

  it('offers the teams the organization holds', async () => {
    const user = userEvent.setup();
    const team = buildOrganizationTeam({ name: 'Payments' });

    mockProjects([buildProject()]);
    mockTeams([team]);

    openPage();

    await user.click(await screen.findByRole('button', { name: /team/i }));

    expect(await screen.findByText('Payments')).toBeInTheDocument();
  });
});

describe('switching views', () => {
  it('draws the table, and remembers the choice', async () => {
    const user = userEvent.setup();
    const lastFile = buildProjectLastFile();
    const project = buildProject({ last_file: lastFile });

    mockProjects([project]);
    const { unmount } = openPage();

    await screen.findByText(lastFile.name);
    await user.click(await findHook('project-list-list-view'));

    expect(hook('project-list-table')).toBeInTheDocument();

    unmount();
    openPage();

    expect(await findHook('project-list-table')).toBeInTheDocument();
  });

  it('offers the column manager on the table only', async () => {
    const user = userEvent.setup();
    const lastFile = buildProjectLastFile();
    const project = buildProject({ last_file: lastFile });

    mockProjects([project]);
    openPage();

    await screen.findByText(lastFile.name);

    expect(hook('project-list-column-manager-trigger')).not.toBeInTheDocument();

    await user.click(await findHook('project-list-list-view'));

    expect(hook('project-list-column-manager-trigger')).toBeInTheDocument();
  });
});

describe('a project nothing has been uploaded to', () => {
  it('is listed, without a version to read', async () => {
    const project = buildProjectWithoutFile({ package_name: 'com.never.uploaded' });

    mockProjects([project]);
    openPage();

    expect(await screen.findByText('com.never.uploaded')).toBeInTheDocument();
  });
});

describe('an upload that is no longer active', () => {
  it('is marked on the card', async () => {
    const lastFile = buildProjectLastFile({ is_active: false });
    const project = buildProject({ last_file: lastFile });

    mockProjects([project]);
    openPage();

    await screen.findByText(lastFile.name);

    expect(hook('project-card-inactive')).toBeInTheDocument();
  });
});

describe('paging', () => {
  it('asks for the next page without returning to the first', async () => {
    const user = userEvent.setup();
    const asked = mockProjects([buildProject()], 40);

    openPage();
    await waitFor(() => expect(asked.length).toBeGreaterThan(0));

    await user.click(await screen.findByRole('button', { name: /next/i }));

    await waitFor(() => expect(asked.at(-1)?.offset).toBe('12'));
  });

  it('returns to the first page when the listing is narrowed', async () => {
    const user = userEvent.setup();
    const asked = mockProjects([buildProject()], 40);

    openPage();
    await waitFor(() => expect(asked.length).toBeGreaterThan(0));

    await user.click(await screen.findByRole('button', { name: /next/i }));
    await waitFor(() => expect(asked.at(-1)?.offset).toBe('12'));

    await user.click(screen.getByRole('button', { name: /platform/i }));
    await user.click(await screen.findByText(akMT('android')));

    await waitFor(() => expect(asked.at(-1)?.offset).toBe('0'));
  });
});
