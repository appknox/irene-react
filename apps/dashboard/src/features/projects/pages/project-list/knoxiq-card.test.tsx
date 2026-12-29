import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useNormalizedRecordCache,
  type ApiRecordType,
  type ApiRecordWithId,
} from '@irene/api/normalization';

import { KnoxiqEndpoints } from '@irene/api/services/knoxiq/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { requestHostNavigation } from '@irene/ember-bridge/host-navigation';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildOrganization,
  buildOrganizationMe,
  buildProject,
  buildProjectLastFile,
  buildProjectWithoutFile,
} from '@tests/factories';

import {
  mockFileExploitability,
  mockFileExploitabilityFailure,
  mockFileRisk,
  mockProjects,
} from '@tests/projects';

import { ProjectListPage } from '@/features/projects/pages/project-list';
import { renderWithRouterContext } from '@tests/render';
import { server } from '@tests/server';

vi.mock('@irene/ember-bridge/host-navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@irene/ember-bridge/host-navigation')>()),
  requestHostNavigation: vi.fn(),
}));

const hook = (name: string) => document.querySelector(`[data-test-${name}]`);

const findHook = (name: string) =>
  waitFor(() => {
    const found = hook(name);

    if (found === null) {
      throw new Error(`nothing carries data-test-${name}`);
    }

    return found;
  });

/**
 * Opens the card listing for an organization that has KnoxIQ.
 *
 * @param knoxiq - Whether the organization is entitled to KnoxIQ.
 * @param beside - Rendered inside the same providers, for a test that writes to the cache.
 */
function openKnoxIqCards(knoxiq = true, beside?: ReactNode) {
  const organization = buildOrganization({ projects_count: 4 });

  organizationStore
    .getState()
    .select(
      { ...organization, ai_features: { ...organization.ai_features, knoxiq } },
      buildOrganizationMe()
    );

  return renderWithRouterContext(
    <Fragment>
      <ProjectListPage />

      {beside}
    </Fragment>
  );
}

/** A file at one of the KnoxIQ scan states, with everything else settled. */
const fileAt = (status: number, overrides = {}) =>
  buildProjectLastFile({ knoxiq_status: status, ...overrides });

beforeEach(() => {
  window.localStorage.clear();
  mockFileRisk({ risk_count_critical: 2, risk_count_passed: 7 });
  mockFileExploitability({ exploitability_count_high: 3, exploitability_count_low: 1 });
});

afterEach(() => {
  window.localStorage.clear();
  organizationStore.getState().clear();
});

describe('which card an organization is given', () => {
  it('draws the KnoxIQ card where the organization has KnoxIQ', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED) })]);
    openKnoxIqCards();

    expect(await findHook('knoxiq-project-card')).toBeInTheDocument();
    expect(hook('project-card')).toBeNull();
  });

  it('draws the card KnoxIQ replaces where it does not', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED) })]);
    openKnoxIqCards(false);

    expect(await findHook('project-card')).toBeInTheDocument();
    expect(hook('knoxiq-project-card')).toBeNull();
  });
});

describe('a file KnoxIQ has graded', () => {
  it('reads how exploitable its findings are, at each likelihood', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED) })]);
    openKnoxIqCards();

    await findHook('knoxiq-exploitability-section');

    expect(await screen.findByText(akMT('knoxIq.exploitabilityLikelihood'))).toBeInTheDocument();
    expect(hook('knoxiq-exploitability="high"')).toHaveTextContent('03');
    expect(hook('knoxiq-exploitability="medium"')).toHaveTextContent('0');
    expect(hook('knoxiq-exploitability="low"')).toHaveTextContent('01');
  });

  it('reads its severities as a bar and a count apiece', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED) })]);
    openKnoxIqCards();

    await findHook('knoxiq-severity-section');

    expect(await screen.findByText(akMT('severityLevel'))).toBeInTheDocument();
    expect(document.querySelector('[data-slot="progress-bar"]')).toBeInTheDocument();
    expect(hook('knoxiq-severity-count="critical"')).toHaveTextContent('02');
    expect(hook('knoxiq-severity-count="passed"')).toHaveTextContent('07');
  });

  it('withholds the findings ring, which the exploitability reading replaces', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED) })]);
    openKnoxIqCards();

    await findHook('knoxiq-severity-section');

    expect(hook('project-severity-chart')).toBeNull();
  });

  it('lights one mark per step of the likelihood', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED) })]);
    openKnoxIqCards();

    await findHook('knoxiq-exploitability-section');

    const lit = (level: string) =>
      document.querySelectorAll(
        `[data-test-knoxiq-exploitability-level="${level}"] [data-test-knoxiq-exploitability-mark="lit"]`
      ).length;

    expect(lit('high')).toBe(3);
    expect(lit('medium')).toBe(2);
    expect(lit('low')).toBe(1);
  });

  // A reviewer may pass a finding by hand, which the passed count is annotated with.
  it('marks the passed count where findings were passed by hand', async () => {
    mockFileRisk({ risk_count_passed: 7, overridden_passed_risk_count: 2 });
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED) })]);
    openKnoxIqCards();

    expect(await findHook('knoxiq-severity-overridden-icon')).toBeInTheDocument();
  });

  it('leaves the mark off where nothing was passed by hand', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED) })]);
    openKnoxIqCards();

    await findHook('knoxiq-severity-section');

    expect(hook('knoxiq-severity-overridden-icon')).toBeNull();
  });

  it('counts untested findings only where the project asks for them', async () => {
    mockFileRisk({ risk_count_unknown: 4 });

    mockProjects([
      buildProject({
        show_unknown_analysis: true,
        last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED),
      }),
    ]);

    openKnoxIqCards();

    await findHook('knoxiq-severity-count="untested"');

    await waitFor(() => expect(hook('knoxiq-severity-count="untested"')).toHaveTextContent('04'));
  });

  it('leaves the untested count out where it does not', async () => {
    mockProjects([
      buildProject({
        show_unknown_analysis: false,
        last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED),
      }),
    ]);

    openKnoxIqCards();

    await findHook('knoxiq-severity-section');

    expect(hook('knoxiq-severity-count="untested"')).toBeNull();
  });

  // Nothing graded still answers, so the counts read as zero rather than as missing.
  it('reads zero at every likelihood where nothing was graded', async () => {
    mockFileExploitability();
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED) })]);
    openKnoxIqCards();

    await findHook('knoxiq-exploitability-section');

    expect(hook('knoxiq-exploitability="high"')).toHaveTextContent('0');
  });

  it('keeps the card readable when the grading cannot be read', async () => {
    mockFileExploitabilityFailure(HTTP_STATUS_CODES.NOT_FOUND);
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED) })]);
    openKnoxIqCards();

    expect(await findHook('knoxiq-exploitability-section')).toBeInTheDocument();
    expect(await findHook('knoxiq-severity-section')).toBeInTheDocument();
  });
});

describe('a file scanned before KnoxIQ', () => {
  it('keeps the findings ring, because there is no grading to read', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.LEGACY) })]);
    openKnoxIqCards();

    expect(await findHook('project-severity-chart')).toBeInTheDocument();
    expect(hook('knoxiq-exploitability-section')).toBeNull();
    expect(hook('knoxiq-severity-section')).toBeNull();
  });

  it('asks for no grading at all', async () => {
    const asked: string[] = [];

    server.use(
      http.get('*/api/v3/files/*/exploitability', ({ request }) => {
        asked.push(request.url);

        return HttpResponse.json({});
      })
    );

    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.LEGACY) })]);
    openKnoxIqCards();

    await findHook('project-severity-chart');
    await waitFor(() => expect(asked).toHaveLength(0));
  });

  it('asks for neither grading nor findings when nothing has been uploaded', async () => {
    const asked: string[] = [];

    const record = ({ request }: { request: Request }) => {
      asked.push(request.url);

      return HttpResponse.json({});
    };

    server.use(
      http.get('*/api/v3/files/*/exploitability', record),
      http.get('*/api/v3/files/*/risk', record)
    );

    mockProjects([buildProject({ last_file: null })]);
    openKnoxIqCards();

    await findHook('knoxiq-project-card');
    await waitFor(() => expect(asked).toHaveLength(0));
  });

  it('is accented as a file from before KnoxIQ', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.LEGACY) })]);
    openKnoxIqCards();

    expect(await findHook('knoxiq-card-accent="legacy"')).toBeInTheDocument();
  });
});

describe('how far KnoxIQ has got, read off the accent', () => {
  it.each([
    ['legacy', ENUMS.KNOXIQ_SCAN_STATUS.LEGACY],
    ['done', ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED],
    ['pending', ENUMS.KNOXIQ_SCAN_STATUS.NOT_TRIGGERED],
    ['pending', ENUMS.KNOXIQ_SCAN_STATUS.PENDING],
    ['pending', ENUMS.KNOXIQ_SCAN_STATUS.RUNNING],
    ['pending', ENUMS.KNOXIQ_SCAN_STATUS.ERRORED],
    ['pending', ENUMS.KNOXIQ_SCAN_STATUS.DISABLED],
  ])('accents a file at %s', async (accent, status) => {
    mockProjects([buildProject({ last_file: fileAt(status) })]);
    openKnoxIqCards();

    expect(await findHook(`knoxiq-card-accent="${accent}"`)).toBeInTheDocument();
  });

  it('accents a project with no upload as one from before KnoxIQ', async () => {
    mockProjects([buildProjectWithoutFile()]);
    openKnoxIqCards();

    expect(await findHook('knoxiq-card-accent="legacy"')).toBeInTheDocument();
  });
});

describe('asking KnoxIQ to grade a file', () => {
  it('offers the control on a file nobody has asked about', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.NOT_TRIGGERED) })]);
    openKnoxIqCards();

    expect(await findHook('knoxiq-run-scan')).toBeInTheDocument();
  });

  it.each([
    ['graded', ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED],
    ['being graded', ENUMS.KNOXIQ_SCAN_STATUS.RUNNING],
    ['from before KnoxIQ', ENUMS.KNOXIQ_SCAN_STATUS.LEGACY],
  ])('withholds the control from a file %s', async (_state, status) => {
    mockProjects([buildProject({ last_file: fileAt(status) })]);
    openKnoxIqCards();

    await findHook('knoxiq-project-card');

    expect(hook('knoxiq-run-scan')).toBeNull();
  });

  // KnoxIQ grades an automated file on its own, so nobody is asked to start one.
  it('withholds the control from a file KnoxIQ grades on its own', async () => {
    mockProjects([
      buildProject({
        last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.NOT_TRIGGERED, { is_knoxiq_automated: true }),
      }),
    ]);

    openKnoxIqCards();

    await findHook('knoxiq-project-card');

    expect(hook('knoxiq-run-scan')).toBeNull();
  });

  it('asks the server for one when the control is pressed', async () => {
    const user = userEvent.setup();
    const file = fileAt(ENUMS.KNOXIQ_SCAN_STATUS.NOT_TRIGGERED);
    const asked: string[] = [];

    server.use(
      http.post(`*/${KnoxiqEndpoints.scan(file.id)}`, ({ request }) => {
        asked.push(request.url);

        return HttpResponse.json({ id: 1, file: file.id, status: 2 });
      })
    );

    mockProjects([buildProject({ last_file: file })]);
    openKnoxIqCards();

    await user.click(await findHook('knoxiq-run-scan'));

    await waitFor(() => expect(asked).toHaveLength(1));
    expect(asked[0]).toContain(`/knoxiq/file/${file.id}/knoxiq_scan/`);
  });

  // The card is a link to the file, so the control inside it must not follow that link.
  it('opens the file once the grading has been accepted', async () => {
    const user = userEvent.setup();
    const file = fileAt(ENUMS.KNOXIQ_SCAN_STATUS.NOT_TRIGGERED);

    server.use(
      http.post('*/api/knoxiq/file/*/knoxiq_scan/', () =>
        HttpResponse.json({ id: 1, file: file.id, status: 2 })
      )
    );

    mockProjects([buildProject({ last_file: file })]);
    openKnoxIqCards();

    await user.click(await findHook('knoxiq-run-scan'));

    await waitFor(() =>
      expect(requestHostNavigation).toHaveBeenCalledWith(`/dashboard/file/${file.id}`)
    );
  });

  it('stays on the listing when the request is refused', async () => {
    const user = userEvent.setup();

    server.use(
      http.post('*/api/knoxiq/file/*/knoxiq_scan/', () =>
        HttpResponse.json({ detail: 'KnoxIQ is already running' }, { status: 400 })
      )
    );

    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.NOT_TRIGGERED) })]);
    openKnoxIqCards();

    await user.click(await findHook('knoxiq-run-scan'));

    await waitFor(() => expect(hook('knoxiq-run-scan')).toBeInTheDocument());
    expect(requestHostNavigation).not.toHaveBeenCalled();
  });

  it('withdraws the control once the grading has been accepted', async () => {
    const user = userEvent.setup();
    const file = fileAt(ENUMS.KNOXIQ_SCAN_STATUS.NOT_TRIGGERED);

    server.use(
      http.post('*/api/knoxiq/file/*/knoxiq_scan/', () =>
        HttpResponse.json({ id: 1, file: file.id, status: 2 })
      )
    );

    mockProjects([buildProject({ last_file: file })]);
    openKnoxIqCards();

    await user.click(await findHook('knoxiq-run-scan'));

    await waitFor(() => expect(hook('knoxiq-run-scan')).toBeNull());
    expect(hook('knoxiq-card-accent="pending"')).toBeInTheDocument();
  });

  it('reports a refused request rather than leaving the control pressed', async () => {
    const user = userEvent.setup();
    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.post('*/api/knoxiq/file/*/knoxiq_scan/', () =>
        HttpResponse.json(
          { detail: 'KnoxIQ is already running' },
          { status: HTTP_STATUS_CODES.BAD_REQUEST }
        )
      )
    );

    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.NOT_TRIGGERED) })]);
    openKnoxIqCards();

    await user.click(await findHook('knoxiq-run-scan'));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('KnoxIQ is already running'));
  });
});

describe('a grading that failed', () => {
  it('says so on the card', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.ERRORED) })]);
    openKnoxIqCards();

    expect(await findHook('knoxiq-status-chip="failed"')).toBeInTheDocument();
  });

  it('says nothing on a file that is being graded', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.RUNNING) })]);
    openKnoxIqCards();

    await findHook('knoxiq-project-card');

    expect(hook('knoxiq-status-chip="failed"')).toBeNull();
  });

  it('takes the place of the control to start one, rather than sitting beside it', async () => {
    mockProjects([
      buildProject({
        last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.ERRORED, { is_knoxiq_automated: false }),
      }),
    ]);

    openKnoxIqCards();

    await findHook('knoxiq-status-chip="failed"');

    expect(hook('knoxiq-run-scan')).toBeNull();
  });
});

describe('the rest of the KnoxIQ card', () => {
  it('reads the file, its package and its platform', async () => {
    const project = buildProject({
      package_name: 'com.knoxiq.app',
      last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED, { name: 'A graded app' }),
    });

    mockProjects([project]);
    openKnoxIqCards();

    expect(await screen.findByText('A graded app')).toBeInTheDocument();
    expect(screen.getByText('com.knoxiq.app')).toBeInTheDocument();
    expect(document.querySelector('[data-slot="platform-icon"]')).toBeInTheDocument();
  });

  it('names the scans by their discipline', async () => {
    mockProjects([buildProject({ last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED) })]);
    openKnoxIqCards();

    await findHook('knoxiq-scan-statuses');

    expect(screen.getByText(akMT('sast'))).toBeInTheDocument();
    expect(screen.getByText(akMT('dast'))).toBeInTheDocument();
    expect(screen.getByText(akMT('api'))).toBeInTheDocument();
  });

  it('reads the penetration test only where the project has it', async () => {
    mockProjects([
      buildProject({
        is_manual_scan_available: true,
        last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED),
      }),
    ]);

    openKnoxIqCards();

    expect(await findHook('knoxiq-scan-status="manual"')).toBeInTheDocument();
  });

  it('leaves it out where the project does not', async () => {
    mockProjects([
      buildProject({
        is_manual_scan_available: false,
        last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED),
      }),
    ]);

    openKnoxIqCards();

    await findHook('knoxiq-scan-statuses');

    expect(hook('knoxiq-scan-status="manual"')).toBeNull();
  });

  it('leaves a file that is no longer active unmarked, as the KnoxIQ card draws no marker', async () => {
    mockProjects([
      buildProject({
        last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED, { is_active: false }),
      }),
    ]);

    openKnoxIqCards();

    await findHook('knoxiq-card-file-id-row');

    expect(hook('project-card-inactive')).toBeNull();
  });

  it('offers the action menu, which withholds the comparison from a graded file', async () => {
    const user = userEvent.setup();

    mockProjects([
      buildProject({
        file_count: 2,
        last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED),
      }),
    ]);

    openKnoxIqCards();

    await user.click(await findHook('project-action-trigger'));

    expect(await findHook('project-action-item="all-uploads"')).toBeInTheDocument();
    expect(hook('project-action-item="compare"')).toBeNull();
  });

  it('offers the comparison on a file from before KnoxIQ', async () => {
    const user = userEvent.setup();

    mockProjects([
      buildProject({ file_count: 2, last_file: fileAt(ENUMS.KNOXIQ_SCAN_STATUS.LEGACY) }),
    ]);

    openKnoxIqCards();

    await user.click(await findHook('project-action-trigger'));

    expect(await findHook('project-action-item="compare"')).toBeInTheDocument();
  });

  it('leads to the file it draws', async () => {
    const file = fileAt(ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED);

    mockProjects([buildProject({ last_file: file })]);
    openKnoxIqCards();

    expect(await findHook('knoxiq-project-card')).toHaveAttribute(
      'href',
      `/dashboard/file/${file.id}`
    );
  });
});

describe('a grading the server reports as it runs', () => {
  /*
    The scan status rides on the file record, which the listing holds through the
    normalizer, so the server's own update is written where the row sits rather
    than being asked for again.
  */
  function CacheWriter({
    record,
    type = 'file',
  }: Readonly<{ record: ApiRecordWithId; type?: ApiRecordType }>) {
    const cache = useNormalizedRecordCache();

    return (
      <button type="button" onClick={() => cache.write(type, record)} data-test-cache-writer>
        write
      </button>
    );
  }

  it('follows the scan status into the card without reading the listing again', async () => {
    const user = userEvent.setup();
    const file = fileAt(ENUMS.KNOXIQ_SCAN_STATUS.NOT_TRIGGERED);
    const asked = mockProjects([buildProject({ last_file: file })]);

    openKnoxIqCards(
      true,
      <CacheWriter record={{ id: file.id, knoxiq_status: ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED }} />
    );

    await findHook('knoxiq-run-scan');

    const sentBefore = asked.length;

    await user.click(await findHook('cache-writer'));

    expect(await findHook('knoxiq-card-accent="done"')).toBeInTheDocument();
    expect(asked).toHaveLength(sentBefore);
  });

  it('withdraws the control to start one once the grading has begun', async () => {
    const user = userEvent.setup();
    const file = fileAt(ENUMS.KNOXIQ_SCAN_STATUS.NOT_TRIGGERED);

    mockProjects([buildProject({ last_file: file })]);

    openKnoxIqCards(
      true,
      <CacheWriter record={{ id: file.id, knoxiq_status: ENUMS.KNOXIQ_SCAN_STATUS.RUNNING }} />
    );

    await findHook('knoxiq-run-scan');
    await user.click(await findHook('cache-writer'));

    await waitFor(() => expect(hook('knoxiq-run-scan')).toBeNull());
  });

  it('counts the findings the grading has read so far', async () => {
    const user = userEvent.setup();
    const file = fileAt(ENUMS.KNOXIQ_SCAN_STATUS.RUNNING);

    mockProjects([buildProject({ last_file: file })]);
    mockFileExploitability({ id: file.id });

    openKnoxIqCards(
      true,
      <CacheWriter
        type="file-exploitability"
        record={{ id: file.id, exploitability_count_high: 7 }}
      />
    );

    await waitFor(() => expect(hook('knoxiq-exploitability="high"')).toHaveTextContent('0'));

    await user.click(await findHook('cache-writer'));

    await waitFor(() => expect(hook('knoxiq-exploitability="high"')).toHaveTextContent('07'));
  });

  it('says so once the grading fails', async () => {
    const user = userEvent.setup();
    const file = fileAt(ENUMS.KNOXIQ_SCAN_STATUS.RUNNING);

    mockProjects([buildProject({ last_file: file })]);

    openKnoxIqCards(
      true,
      <CacheWriter record={{ id: file.id, knoxiq_status: ENUMS.KNOXIQ_SCAN_STATUS.ERRORED }} />
    );

    await findHook('knoxiq-project-card');
    await user.click(await findHook('cache-writer'));

    expect(await findHook('knoxiq-status-chip="failed"')).toBeInTheDocument();
  });
});
