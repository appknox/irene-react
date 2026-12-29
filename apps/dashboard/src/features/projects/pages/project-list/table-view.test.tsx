import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { organizationStore } from '@irene/api/stores/organization';
import { requestHostNavigation } from '@irene/ember-bridge/host-navigation';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  buildOrganization,
  buildOrganizationMe,
  buildProject,
  buildProjectFileTag,
  buildProjectLastFile,
} from '@tests/factories';

import { ProjectListPage } from '@/features/projects/pages/project-list';
import { mockFileRisk, mockProjects } from '@tests/projects';
import { renderWithRouterContext } from '@tests/render';

vi.mock('@irene/ember-bridge/host-navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@irene/ember-bridge/host-navigation')>()),
  requestHostNavigation: vi.fn(),
}));

const VIEW_STORAGE_KEY = 'irene:project-view-type';

const hook = (name: string) => document.querySelector<HTMLElement>(`[data-test-${name}]`);

const findHook = (name: string) =>
  waitFor(() => {
    const found = hook(name);

    if (found === null) {
      throw new Error(`nothing carries data-test-${name}`);
    }

    return found;
  });

// A column checkbox is a Radix button, and a fixed column's is disabled.
const hideableBoxes = () =>
  Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      '[data-test-project-column-manager-checkbox]:not([disabled])'
    )
  );

// The tags column opens hidden, so a test that takes one away picks a shown one.
function shownBox() {
  const box = hideableBoxes().find(
    (candidate) => candidate.getAttribute('data-state') === 'checked'
  );

  if (box === undefined) {
    throw new Error('no column the reader may hide is showing');
  }

  return box;
}

const headerCount = () =>
  document.querySelectorAll('[data-test-project-list-table] thead th').length;

/** Opens the listing already on the table, which is where the columns live. */
function openTable(knoxiq = false) {
  window.localStorage.setItem(VIEW_STORAGE_KEY, 'list');

  const organization = buildOrganization({ projects_count: 4 });

  organizationStore
    .getState()
    .select(
      { ...organization, ai_features: { ...organization.ai_features, knoxiq } },
      buildOrganizationMe()
    );

  return renderWithRouterContext(<ProjectListPage />);
}

beforeEach(() => {
  window.localStorage.clear();
  mockFileRisk();
  vi.mocked(requestHostNavigation).mockClear();
});

afterEach(() => {
  window.localStorage.clear();
  organizationStore.getState().clear();
});

describe('the table', () => {
  it('draws a row per project', async () => {
    const lastFile = buildProjectLastFile();
    const project = buildProject({ last_file: lastFile });

    mockProjects([project]);
    openTable();

    const table = await findHook('project-list-table');

    expect(within(table).getByText(lastFile.name)).toBeInTheDocument();
  });

  it('leaves the tags out until the reader asks for them, as irene does', async () => {
    const tag = buildProjectFileTag({ name: 'payments' });
    const project = buildProject({ last_file: buildProjectLastFile({ tags: [tag] }) });

    mockProjects([project]);
    openTable();

    await findHook('project-list-table');

    expect(screen.queryByText('payments')).not.toBeInTheDocument();
  });

  it('reads how far each scan has got', async () => {
    const project = buildProject({
      last_file: buildProjectLastFile({ is_static_done: true, is_dynamic_done: false }),
    });

    mockProjects([project]);
    openTable();

    expect(await findHook('project-scan-status-cell')).toBeInTheDocument();
  });

  it('counts the findings of the upload', async () => {
    mockFileRisk({ risk_count_critical: 3 });
    mockProjects([buildProject()]);
    openTable();

    await findHook('project-severity-cell');

    expect(await screen.findByText('3')).toBeInTheDocument();
  });

  it('opens the file when a row is acted on', async () => {
    const user = userEvent.setup();
    const lastFile = buildProjectLastFile();
    const project = buildProject({ last_file: lastFile });

    mockProjects([project]);
    openTable();

    const table = await findHook('project-list-table');

    await user.click(within(table).getByText(lastFile.name));

    expect(requestHostNavigation).toHaveBeenCalledWith(`/dashboard/file/${lastFile.id}`);
  });
});

describe('the row actions', () => {
  it('offers the settings of every project', async () => {
    const user = userEvent.setup();
    const project = buildProject({ file_count: 1 });

    mockProjects([project]);
    openTable();

    await user.click(await findHook('project-action-trigger'));

    const settings = await screen.findByText(/settings/i);

    expect(settings).toBeInTheDocument();
    expect(hook('project-action-item="compare"')).not.toBeInTheDocument();
  });

  it('draws a pointer at the trigger it opened from', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject({ file_count: 3 })]);
    openTable();

    await user.click(await findHook('project-action-trigger'));
    await findHook('project-action-item="all-uploads"');

    expect(document.querySelector('[data-slot="menu-arrow"]')).toBeInTheDocument();
  });

  it('keeps the trigger lit while the menu it opened is up', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject({ file_count: 3 })]);
    openTable();

    const trigger = await findHook('project-action-trigger');

    expect(trigger).toHaveAttribute('data-state', 'closed');

    await user.click(trigger);

    await waitFor(() => expect(trigger).toHaveAttribute('data-state', 'open'));
  });

  it('closes the menu once the row it belongs to is scrolled away', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject({ file_count: 3 })]);
    openTable();

    await user.click(await findHook('project-action-trigger'));
    await findHook('project-action-item="all-uploads"');

    // Listened for a frame after opening, so the scroll has to come after one too.
    await act(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      document.dispatchEvent(new Event('scroll'));
    });

    await waitFor(() => expect(hook('project-action-item="all-uploads"')).toBeNull());
  });

  it('offers the uploads and the comparison only where there is more than one upload', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject({ file_count: 3 })]);
    openTable();

    await user.click(await findHook('project-action-trigger'));

    expect(await findHook('project-action-item="all-uploads"')).toBeInTheDocument();
    expect(hook('project-action-item="compare"')).toBeInTheDocument();
  });

  it('withholds the comparison from a KnoxIQ organization on a KnoxIQ scan', async () => {
    const user = userEvent.setup();

    mockProjects([
      buildProject({
        file_count: 3,
        last_file: buildProjectLastFile({
          knoxiq_status: ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED,
        }),
      }),
    ]);

    openTable(true);

    await user.click(await findHook('project-action-trigger'));
    await findHook('project-action-item="all-uploads"');

    expect(hook('project-action-item="compare"')).not.toBeInTheDocument();
  });

  it('hands an entry to the host rather than following it here', async () => {
    const user = userEvent.setup();
    const project = buildProject({ file_count: 1 });

    mockProjects([project]);
    openTable();

    await user.click(await findHook('project-action-trigger'));
    await user.click(await findHook('project-action-item="settings"'));

    expect(requestHostNavigation).toHaveBeenCalledWith(`/dashboard/project/${project.id}/settings`);
  });

  // A modifier-click is the reader asking for a tab of their own, which the host cannot give them.
  it('leaves a modifier-click to the browser rather than handing it to the host', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject({ file_count: 1 })]);
    openTable();

    await user.click(await findHook('project-action-trigger'));

    const settings = await findHook('project-action-item="settings"');

    await user.keyboard('{Meta>}');
    await user.click(settings);
    await user.keyboard('{/Meta}');

    expect(requestHostNavigation).not.toHaveBeenCalled();
  });

  it('withholds the menu from a project whose upload has no icon', async () => {
    mockProjects([buildProject({ last_file: buildProjectLastFile({ icon_url: '' }) })]);
    openTable();

    expect(await findHook('project-action-trigger')).toBeDisabled();
  });
});

// A row of the column list, by the field it carries.
function managerItem(field: string) {
  const item = document.querySelector<HTMLElement>(
    `[data-test-project-column-manager-item="${field}"]`
  );

  if (item === null) {
    throw new Error(`no row of the column list carries ${field}`);
  }

  return item;
}

// The fields of the column list, top to bottom.
const managerOrder = () =>
  Array.from(document.querySelectorAll('[data-test-project-column-manager-item]')).map((item) =>
    item.getAttribute('data-test-project-column-manager-item')
  );

/** Carries a column onto another and lets go of it there. */
function dragOnto(from: string, to: string) {
  fireEvent.dragStart(managerItem(from));
  fireEvent.dragOver(managerItem(to));
  fireEvent.drop(managerItem(to));
  fireEvent.dragEnd(managerItem(from));
}

describe('the column manager', () => {
  const openManager = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(await findHook('project-list-column-manager-trigger'));

    return findHook('project-column-manager-drawer');
  };

  it('lists every column the table can draw', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    expect(
      document.querySelectorAll('[data-test-project-column-manager-item]').length
    ).toBeGreaterThan(1);
  });

  it('takes a column out of the table once it is applied', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    const columnsBefore = headerCount();

    await user.click(shownBox());
    await user.click(await findHook('project-column-manager-apply'));

    await waitFor(() => expect(headerCount()).toBe(columnsBefore - 1));
  });

  it('remembers the layout for the next visit', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    const { unmount } = openTable();

    await openManager(user);

    await user.click(shownBox());
    await user.click(await findHook('project-column-manager-apply'));

    await waitFor(() =>
      expect(window.localStorage.getItem('irene:project-list-columns')).not.toBeNull()
    );

    const columnsAfter = headerCount();

    unmount();
    openTable();

    await findHook('project-list-table');

    await waitFor(() => expect(headerCount()).toBe(columnsAfter));
  });

  it('puts the columns back as they were declared', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    const columnsBefore = headerCount();

    await user.click(shownBox());
    await user.click(await findHook('project-column-manager-reset'));
    await user.click(await findHook('project-column-manager-apply'));

    await waitFor(() => expect(headerCount()).toBe(columnsBefore));
  });

  it('turns every column that may be hidden over at once', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    await user.click(await findHook('project-column-manager-select-all'));

    const states = hideableBoxes().map((box) => box.getAttribute('data-state'));

    expect(new Set(states).size).toBe(1);
  });

  it('moves a column to where it is dropped', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    const before = managerOrder();

    dragOnto('tags', 'packageName');

    await waitFor(() => expect(managerOrder()).not.toEqual(before));

    const after = managerOrder();

    expect(after.indexOf('tags')).toBeLessThan(after.indexOf('packageName'));
  });

  it('draws the table in the order the columns were left in', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    dragOnto('lastFile.version', 'packageName');

    await user.click(await findHook('project-column-manager-apply'));

    await waitFor(() => {
      const headers = Array.from(
        document.querySelectorAll('[data-test-project-list-table] thead th')
      ).map((cell) => cell.textContent);

      expect(headers.indexOf('Version')).toBeLessThan(headers.indexOf('Package Name'));
    });
  });

  it('marks the row a column is being carried over', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    fireEvent.dragStart(managerItem('tags'));
    fireEvent.dragOver(managerItem('packageName'));

    await waitFor(() =>
      expect(managerItem('packageName').className).toContain('shadow-[inset_0_-2px_0_0')
    );
  });

  it('takes the mark off once the column is carried away again', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    fireEvent.dragStart(managerItem('tags'));
    fireEvent.dragOver(managerItem('packageName'));
    fireEvent.dragLeave(managerItem('packageName'));

    await waitFor(() =>
      expect(managerItem('packageName').className).not.toContain('shadow-[inset_0_-2px_0_0')
    );
  });

  it('marks nothing while a column is carried over itself', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    fireEvent.dragStart(managerItem('tags'));
    fireEvent.dragOver(managerItem('tags'));

    expect(managerItem('tags').className).not.toContain('shadow-[inset_0_-2px_0_0');
  });

  it('leaves the order alone when a column is dropped on itself', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    const before = managerOrder();

    dragOnto('tags', 'tags');

    expect(managerOrder()).toEqual(before);
  });

  it('leaves the order alone when nothing is being carried', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    const before = managerOrder();

    fireEvent.drop(managerItem('packageName'));

    expect(managerOrder()).toEqual(before);
  });

  it('dims the column being carried and clears it once the drag ends', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    fireEvent.dragStart(managerItem('tags'));

    await waitFor(() => expect(managerItem('tags').className).toContain('opacity-50'));

    fireEvent.dragEnd(managerItem('tags'));

    await waitFor(() => expect(managerItem('tags').className).not.toContain('opacity-50'));
  });

  it('refuses to carry a pinned column', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    expect(managerItem('lastFile.id')).not.toHaveAttribute('draggable', 'true');
    expect(managerItem('tags')).toHaveAttribute('draggable', 'true');
  });

  it('throws the draft away when the drawer is closed without applying', async () => {
    const user = userEvent.setup();

    mockProjects([buildProject()]);
    openTable();

    await openManager(user);

    const columnsBefore = headerCount();

    await user.click(shownBox());
    await user.keyboard('{Escape}');

    await waitFor(() => expect(hook('project-column-manager-drawer')).not.toBeInTheDocument());

    expect(headerCount()).toBe(columnsBefore);
  });
});

describe('the controls that carry only an icon', () => {
  it('names the two view toggles and says which is on', async () => {
    mockProjects([buildProject()]);
    openTable();

    await findHook('project-list-table');

    expect(screen.getByRole('button', { name: akMT('cardView') })).toHaveAttribute(
      'aria-pressed',
      'false'
    );

    expect(screen.getByRole('button', { name: akMT('listView') })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('names the column manager', async () => {
    mockProjects([buildProject()]);
    openTable();

    await findHook('project-list-table');

    expect(screen.getByRole('button', { name: /manage columns/i })).toBeInTheDocument();
  });
});
