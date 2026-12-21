import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { organizationStore } from '@irene/api/stores/organization';

import {
  buildOrganization,
  buildOrganizationMe,
  buildProject,
  buildProjectLastFile,
} from '@tests/factories';

import { ProjectList } from '@/embed/pages/project-list';
import { setHostDrawsTheWait } from '@/embed/screen-wait';
import { mockFileRisk, mockProjects } from '@tests/projects';
import { renderWithProviders } from '@tests/render';

const HOST_PATH = '/dashboard/projects';

/** Puts the host at an address, as it would be before the screen mounts. */
const hostIsAt = (pathname: string) => window.history.replaceState({}, '', pathname);

beforeEach(() => {
  window.localStorage.clear();
  hostIsAt(HOST_PATH);
  setHostDrawsTheWait(false);

  organizationStore
    .getState()
    .select(buildOrganization({ projects_count: 4 }), buildOrganizationMe());

  mockFileRisk();
});

afterEach(() => {
  setHostDrawsTheWait(false);
  organizationStore.getState().clear();
});

describe('the embedded project listing', () => {
  it('draws the listing at the address the host is already at', async () => {
    const lastFile = buildProjectLastFile();
    const project = buildProject({ last_file: lastFile });

    mockProjects([project]);

    renderWithProviders(<ProjectList />);

    expect(await screen.findByText(lastFile.name)).toBeInTheDocument();
  });

  it('leaves the host address alone', async () => {
    const lastFile = buildProjectLastFile();
    const project = buildProject({ last_file: lastFile });

    mockProjects([project]);

    renderWithProviders(<ProjectList />);

    await screen.findByText(lastFile.name);

    expect(window.location.pathname).toBe(HOST_PATH);
  });

  it('does not change the address as the reader narrows the listing', async () => {
    const lastFile = buildProjectLastFile();
    const project = buildProject({ last_file: lastFile });
    const asked = mockProjects([project]);

    renderWithProviders(<ProjectList />);

    await screen.findByText(lastFile.name);
    await waitFor(() => expect(asked.length).toBeGreaterThan(0));

    expect(window.location.search).toBe('');
    expect(window.location.pathname).toBe(HOST_PATH);
  });

  it('leaves the browser tab named as the host named it', async () => {
    const lastFile = buildProjectLastFile();

    document.title = 'Projects | Appknox';
    mockProjects([buildProject({ last_file: lastFile })]);

    renderWithProviders(<ProjectList />);

    await screen.findByText(lastFile.name);

    expect(document.title).toBe('Projects | Appknox');
  });

  it('draws nothing under a placeholder the host is still showing', async () => {
    setHostDrawsTheWait(true);
    mockProjects([buildProject()]);

    const { container } = renderWithProviders(<ProjectList />);

    expect(container.querySelector('[data-test-project-list-loader]')).not.toBeInTheDocument();
  });

  it('asks for the first page of projects on the way in', async () => {
    const asked = mockProjects([buildProject()]);

    renderWithProviders(<ProjectList />);

    await waitFor(() => expect(asked.length).toBeGreaterThan(0));

    expect(asked[0]).toMatchObject({ limit: '12', offset: '0' });
  });
});
