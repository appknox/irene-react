import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FileEndpoints } from '@irene/api/services/file/endpoints';
import { ProjectEndpoints } from '@irene/api/services/project/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  buildOrganization,
  buildOrganizationMe,
  buildProject,
  buildProjectFileTag,
  buildProjectLastFile,
  buildProjectListResponse,
  buildProjectWithoutFile,
} from '@tests/factories';

import { ProjectListPage } from '@/features/projects/pages/project-list';
import { DEFAULT_PROJECT_COLUMNS } from '@/features/projects/utils/columns';
import { mockFileRisk, mockProjects } from '@tests/projects';
import { renderWithRouterContext } from '@tests/render';
import { server } from '@tests/server';

const COLUMN_STORAGE_KEY = 'irene:project-list-columns';
const VIEW_STORAGE_KEY = 'irene:project-view-type';

const hook = (name: string) => document.querySelector(`[data-test-${name}]`);

const findHook = (name: string) =>
  waitFor(() => {
    const found = hook(name);

    if (found === null) {
      throw new Error(`nothing carries data-test-${name}`);
    }

    return found;
  });

/** Opens the table with every column the reader can turn on already showing. */
function openTableWithEveryColumn(features: Record<string, boolean> = {}) {
  window.localStorage.setItem(VIEW_STORAGE_KEY, 'list');

  window.localStorage.setItem(
    COLUMN_STORAGE_KEY,
    JSON.stringify(
      Object.fromEntries(
        DEFAULT_PROJECT_COLUMNS.map((column) => [column.field, { selected: true }])
      )
    )
  );

  const organization = buildOrganization({ projects_count: 4 });

  organizationStore
    .getState()
    .select(
      { ...organization, features: { ...organization.features, ...features } },
      buildOrganizationMe()
    );

  return renderWithRouterContext(<ProjectListPage />);
}

beforeEach(() => {
  window.localStorage.clear();
  mockFileRisk();
});

afterEach(() => {
  window.localStorage.clear();
  organizationStore.getState().clear();
});

describe('the tags column', () => {
  it('reads every tag on the upload once the column is shown', async () => {
    const project = buildProject({
      last_file: buildProjectLastFile({
        tags: [buildProjectFileTag({ name: 'payments' }), buildProjectFileTag({ name: 'retail' })],
      }),
    });

    mockProjects([project]);
    openTableWithEveryColumn();

    await findHook('project-tags-cell');

    expect(screen.getByText('payments')).toBeInTheDocument();
    expect(screen.getByText('retail')).toBeInTheDocument();
  });

  it('says so where the upload carries no tags', async () => {
    mockProjects([buildProject({ last_file: buildProjectLastFile({ tags: [] }) })]);
    openTableWithEveryColumn();

    expect(await findHook('project-tags-empty')).toBeInTheDocument();
  });

  it('says so for a project nothing has been uploaded to', async () => {
    mockProjects([buildProjectWithoutFile()]);
    openTableWithEveryColumn();

    expect(await findHook('project-tags-empty')).toBeInTheDocument();
  });
});

describe('a row for a project nothing has been uploaded to', () => {
  it('draws every column without a file to read them from', async () => {
    const project = buildProjectWithoutFile({ package_name: 'com.never.uploaded' });

    mockProjects([project]);
    openTableWithEveryColumn();

    await findHook('project-list-table');

    expect(await screen.findByText('com.never.uploaded')).toBeInTheDocument();
    expect(hook('project-name-cell')).toBeInTheDocument();
    expect(hook('project-scan-status-cell')).toBeInTheDocument();
  });
});

describe('the scan status column', () => {
  it('offers the penetration test only where the organization has bought it', async () => {
    mockProjects([
      buildProject({
        is_manual_scan_available: true,
        last_file: buildProjectLastFile({ manual: ENUMS.MANUAL.REQUESTED, is_manual_done: false }),
      }),
    ]);

    openTableWithEveryColumn();

    const cell = await findHook('project-scan-status-cell');

    expect(cell.querySelectorAll('[data-test-project-scan-status]')).toHaveLength(4);
  });

  it('reads three scans for a project without it', async () => {
    mockProjects([buildProject({ is_manual_scan_available: false })]);
    openTableWithEveryColumn();

    const cell = await findHook('project-scan-status-cell');

    expect(cell.querySelectorAll('[data-test-project-scan-status]')).toHaveLength(3);
  });
});

describe('the severity column', () => {
  it('counts the untested only where the project asks for unknown analysis', async () => {
    mockFileRisk({ risk_count_unknown: 7 });
    mockProjects([buildProject({ show_unknown_analysis: true })]);

    openTableWithEveryColumn();

    await findHook('project-severity-cell');

    expect(await screen.findByText('7')).toBeInTheDocument();
  });

  it('marks the passed count where findings were passed by hand', async () => {
    mockFileRisk({ risk_count_passed: 2, overridden_passed_risk_count: 1 });
    mockProjects([buildProject()]);

    openTableWithEveryColumn();

    expect(await findHook('project-severity-overridden-icon')).toBeInTheDocument();
  });
});

describe('the search box', () => {
  it('offers nothing to clear while it is empty', async () => {
    mockProjects([buildProject()]);
    openTableWithEveryColumn();

    await findHook('project-search-input');

    expect(hook('project-search-clear')).not.toBeInTheDocument();
  });

  it('clears what was typed and puts the whole listing back', async () => {
    const user = userEvent.setup();
    const everything = buildProject({ package_name: 'com.everything' });
    const matching = buildProject({ package_name: 'com.mfva' });

    server.use(
      http.get(`*/${ProjectEndpoints.list()}`, ({ request }) => {
        const query = new URL(request.url).searchParams.get('q');

        return HttpResponse.json(buildProjectListResponse(query ? [matching] : [everything]));
      })
    );

    openTableWithEveryColumn();

    const field = await findHook('project-search-input');

    await user.type(field, 'mfva');

    expect(await screen.findByText('com.mfva')).toBeInTheDocument();

    await user.click(await findHook('project-search-clear'));

    expect((field as HTMLInputElement).value).toBe('');
    expect(await screen.findByText('com.everything')).toBeInTheDocument();
  });
});

describe('sorting and the scan-type filter', () => {
  it('asks the server for the order the reader chose', async () => {
    const user = userEvent.setup();
    const asked = mockProjects([buildProject()]);

    openTableWithEveryColumn();

    await findHook('project-list-table');

    await user.click(screen.getByRole('button', { name: /sort/i }));
    await user.click(await screen.findByText(/A -> Z/));

    await waitFor(() => expect(asked.at(-1)?.sorting).toBe('package_name'));
  });

  it('asks the server for the scan type the reader chose', async () => {
    const user = userEvent.setup();
    const asked = mockProjects([buildProject()]);

    openTableWithEveryColumn();

    await findHook('project-list-table');

    await user.click(screen.getByRole('button', { name: /scan type/i }));
    await user.click(await screen.findByText(akMT('static')));

    await waitFor(() =>
      expect(asked.at(-1)?.scan_type).toBe(String(ENUMS.SCAN_TYPE_FILTER.STATIC_SCAN))
    );
  });

  it('withholds the penetration test from an organization that has not bought it', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTableWithEveryColumn();

    await findHook('project-list-table');

    await user.click(screen.getByRole('button', { name: /scan type/i }));
    await screen.findByText(akMT('static'));

    expect(screen.queryByText(akMT('manual'))).not.toBeInTheDocument();
  });
});

describe('an organization that has bought penetration testing', () => {
  it('offers the penetration test as a scan type to filter by', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTableWithEveryColumn({ manualscan: true });

    await findHook('project-list-table');

    await user.click(screen.getByRole('button', { name: /scan type/i }));

    expect(await screen.findByText(akMT('manual'))).toBeInTheDocument();
  });
});

describe('the findings chart', () => {
  it('draws a placeholder ring while the counts are still coming', async () => {
    // Never answered, so the chart is read in the state it holds while it waits.
    server.use(http.get(`*/${FileEndpoints.risk('*')}`, () => new Promise(() => undefined)));

    organizationStore
      .getState()
      .select(buildOrganization({ projects_count: 4 }), buildOrganizationMe());

    mockProjects([buildProject()]);
    renderWithRouterContext(<ProjectListPage />);

    expect(await findHook('project-severity-chart-pending')).toBeInTheDocument();
  });
});

describe('the card of a project with penetration testing', () => {
  it('reads the penetration test beside the three scans', async () => {
    organizationStore
      .getState()
      .select(buildOrganization({ projects_count: 4 }), buildOrganizationMe());

    mockProjects([
      buildProject({
        is_manual_scan_available: true,
        last_file: buildProjectLastFile({ manual: ENUMS.MANUAL.REQUESTED, is_manual_done: false }),
      }),
    ]);

    renderWithRouterContext(<ProjectListPage />);

    expect(await findHook('project-card')).toBeInTheDocument();
    expect(screen.getByText(akMT('manual'))).toBeInTheDocument();
  });

  it('leaves it out for a project without it', async () => {
    organizationStore
      .getState()
      .select(buildOrganization({ projects_count: 4 }), buildOrganizationMe());

    mockProjects([buildProject({ is_manual_scan_available: false })]);

    renderWithRouterContext(<ProjectListPage />);

    await findHook('project-card');

    expect(screen.queryByText(akMT('manual'))).not.toBeInTheDocument();
  });
});

describe('findings a reviewer has passed by hand', () => {
  it('marks the severity whose passed count was overridden', async () => {
    organizationStore
      .getState()
      .select(buildOrganization({ projects_count: 4 }), buildOrganizationMe());

    mockFileRisk({ risk_count_critical: 2, overridden_passed_risk_count: 1 });
    mockProjects([buildProject()]);

    renderWithRouterContext(<ProjectListPage />);

    expect(await findHook('project-severity-overridden-icon')).toBeInTheDocument();
  });

  it('leaves the mark off where nothing was overridden', async () => {
    organizationStore
      .getState()
      .select(buildOrganization({ projects_count: 4 }), buildOrganizationMe());

    mockFileRisk({ risk_count_critical: 2, overridden_passed_risk_count: 0 });
    mockProjects([buildProject()]);

    renderWithRouterContext(<ProjectListPage />);

    // Waited on, so the counts have landed before the mark is looked for.
    expect(await screen.findByText('2')).toBeInTheDocument();
    expect(document.querySelector('[data-test-project-severity-overridden-icon]')).toBeNull();
  });
});

describe('a search too short to send', () => {
  // Two characters never reach the server, so clearing them asks for nothing.
  it('asks the server for nothing when the typing is cleared', async () => {
    const user = userEvent.setup();
    const asked = mockProjects([buildProject()]);

    openTableWithEveryColumn();

    const field = await findHook('project-search-input');

    await user.type(field, 'mf');

    const sentWhileTyping = asked.length;

    await user.click(await findHook('project-search-clear'));

    expect((field as HTMLInputElement).value).toBe('');
    expect(asked).toHaveLength(sentWhileTyping);
  });
});
