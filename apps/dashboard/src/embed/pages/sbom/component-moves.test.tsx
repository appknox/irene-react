import { act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';

import { SbomEndpoints, type ApiSbomComponent } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';

import {
  buildComponentPage,
  mockComponentPage,
  type ComponentPage,
} from '@tests/sbom-component-details';

import { DASHBOARD_MAIN_SCROLL_CONTAINER_ID } from '@/layouts/dashboard-layout/scroll-container';
import { buildApiSbomComponent, buildApiSbomVulnerabilityAudit } from '@tests/factories';
import { idOf, insightsPath, shownId } from '@tests/sbom-component-insights';
import { control, mockDependencies, nodeRow } from '@tests/sbom-component-tree';
import { mountUnderHost } from '@tests/sbom-embed-host';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

const pathname = () => window.location.pathname;

const press = async (user: ReturnType<typeof userEvent.setup>, tab: string) =>
  user.click(await element('sbom-component-tab', tab));

/** Steps the browser, and waits until it is there. */
const step = async (by: 'back' | 'forward', to: string) => {
  act(() => window.history[by]());
  await waitFor(() => expect(pathname()).toBe(to));
};

const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

const showsTab = (tab: string) =>
  waitFor(() => expect(query('sbom-component-tab', tab)).toHaveAttribute('aria-selected', 'true'));

/** Refuses the parents of the component until the returned function is called. */
function refuseParents({ component, parents }: ComponentPage) {
  let isRefused = true;

  server.use(
    http.get(buildAPITestURL(SbomEndpoints.componentParents(component.id)), () =>
      isRefused
        ? new HttpResponse(null, { status: HTTP_STATUS_CODES.NOT_FOUND })
        : HttpResponse.json({
            count: parents.length,
            next: null,
            previous: null,
            results: parents,
          })
    )
  );

  return () => {
    isRefused = false;
  };
}

/** A dependency under its one parent, with the tree that shows both. */
function buildDependency() {
  const parent = buildApiSbomComponent({ dependency_count: 1, is_dependency: false });
  const page = buildComponentPage({ component: { is_dependency: true }, parents: [parent] });

  const spies = mockComponentPage(page, { parentsById: new Map([[String(parent.id), []]]) });

  mockDependencies(
    new Map<ApiSbomComponent['id'], ApiSbomComponent[]>([[parent.id, [page.component]]])
  );

  return { page, parent, spies };
}

describe('moving about a component while irene keeps its own idea of the address', () => {
  let host: ReturnType<typeof mountUnderHost> | undefined;

  afterEach(() => {
    host?.leave();
    host = undefined;
    document.getElementById(DASHBOARD_MAIN_SCROLL_CONTAINER_ID)?.remove();
  });

  it('changes tab in place, each a step of its own that Back and Forward return to', async () => {
    const user = userEvent.setup();
    const page = buildComponentPage();
    const spies = mockComponentPage(page);
    const vulnerabilities = `${page.base}/0/vulnerabilities`;

    host = mountUnderHost(page.path);

    await press(user, 'vulnerabilities');
    await element('sbom-vulnerabilities');
    expect(pathname()).toBe(vulnerabilities);

    await press(user, 'overview');
    await showsTab('overview');
    expect(pathname()).toBe(page.path);

    await step('back', vulnerabilities);
    await showsTab('vulnerabilities');
    await step('back', page.path);
    await showsTab('overview');
    await step('forward', vulnerabilities);
    await showsTab('vulnerabilities');

    expect(host.asked).not.toHaveBeenCalled();
    expect(host.mounted).toHaveBeenCalledTimes(1);
    expect(spies.component).toHaveBeenCalledTimes(1);
  });

  it('reads nothing and adds no history entry when the open tab is pressed again', async () => {
    const user = userEvent.setup();
    const page = buildComponentPage();
    const spies = mockComponentPage(page);

    host = mountUnderHost(page.path);

    await press(user, 'vulnerabilities');
    await element('sbom-vulnerabilities');

    const entries = window.history.length;

    await press(user, 'vulnerabilities');
    await showsTab('vulnerabilities');
    await wait(50);

    expect(window.history).toHaveLength(entries);
    expect(spies.component).toHaveBeenCalledTimes(1);
    expect(host.asked).not.toHaveBeenCalled();
  });

  it('hands a tree label for another component to irene after a tab change', async () => {
    const user = userEvent.setup();
    const { page, parent } = buildDependency();
    const other = `${page.scan.path}/components/${parent.id}/0/overview`;

    host = mountUnderHost(page.path);
    await press(user, 'vulnerabilities');
    await element('sbom-vulnerabilities');
    await press(user, 'overview');
    await user.click(control(await nodeRow(parent.id), 'sbom-tree-label'));

    await waitFor(() => expect(query('sbom-component-title')).toHaveTextContent(parent.name));

    expect(host.asked).toHaveBeenCalledExactlyOnceWith(other);
    expect(pathname()).toBe(other);
  });

  it('hands the scan step of the trail to irene after a tab change', async () => {
    const user = userEvent.setup();
    const page = buildComponentPage();

    mockComponentPage(page);
    host = mountUnderHost(page.path);
    await press(user, 'vulnerabilities');
    await element('sbom-vulnerabilities');

    const link = document.querySelectorAll<HTMLElement>('[data-test-breadcrumb-link]')[1];

    await user.click(link);
    await element('sbom-scan-details-page');

    expect(host.asked).toHaveBeenCalledExactlyOnceWith(`${page.scan.path}?tab=complete`);
    expect(pathname()).toBe(page.scan.path);
  });

  it('hands "View insight" to irene after a tab change, and Back returns to that tab', async () => {
    const user = userEvent.setup();

    const audit = buildApiSbomVulnerabilityAudit({ reachability: { verdict: 'NO_PATH_FOUND' } });

    const page = buildComponentPage({ vulnerabilities: [audit] });

    mockComponentPage(page);
    host = mountUnderHost(page.path);
    await press(user, 'vulnerabilities');
    await user.click(await element('sbom-vulnerability-toggle'));
    await user.click(await element('sbom-vulnerability-insight-link'));
    await waitFor(() => expect(shownId()).toBe(idOf(audit)));

    expect(host.asked).toHaveBeenCalledExactlyOnceWith(
      `${insightsPath(page)}?vuln=${encodeURIComponent(idOf(audit))}`
    );

    expect(host.mounted).toHaveBeenCalledTimes(2);

    await step('back', `${page.base}/0/vulnerabilities`);
    await showsTab('vulnerabilities');
    expect(host.believes()).toBe(`${page.base}/0/vulnerabilities`);
  });

  it('replaces a wrong parent in place, so Back leaves the page', async () => {
    const { page, spies } = buildDependency();
    const wrong = `${page.base}/999999/overview`;

    window.history.pushState({ path: page.scan.path }, '', page.scan.path);
    host = mountUnderHost(wrong);

    await waitFor(() => expect(pathname()).toBe(page.path));
    await element('sbom-tree');

    expect(host.asked).not.toHaveBeenCalled();
    expect(host.believes()).toBe(wrong);
    expect(host.mounted).toHaveBeenCalledTimes(1);

    const own = spies.component.mock.calls.filter(([id]) => id === String(page.component.id));

    expect(own).toHaveLength(2);

    await step('back', page.scan.path);
    await element('sbom-scan-details-page');
  });

  /* irene still has the wrong parent, so Back is a move to another parent for it and it mounts anew. */
  it('returns to the overview by Back after a wrong parent and a tab change', async () => {
    const user = userEvent.setup();
    const { page } = buildDependency();

    host = mountUnderHost(`${page.base}/999999/overview`);
    await waitFor(() => expect(pathname()).toBe(page.path));
    await press(user, 'vulnerabilities');
    await element('sbom-vulnerabilities');

    await step('back', page.path);
    await element('sbom-tree');
    expect(host.believes()).toBe(page.path);
    expect(host.mounted).toHaveBeenCalledTimes(2);
    expect(host.asked).not.toHaveBeenCalled();
  });

  /* The redirect names the scan of the component's record, which the address may have wrong. */
  it('replaces a wrong parent in place under a scan that is not the component’s', async () => {
    const { page } = buildDependency();

    const wrong = page.path
      .replace(page.scan.path, `${page.scan.path}999`)
      .replace('/0/overview', '/999999/overview');

    host = mountUnderHost(wrong);

    await waitFor(() => expect(pathname()).toBe(page.path));
    await element('sbom-tree');
    expect(host.asked).not.toHaveBeenCalled();
  });

  it("opens the component's own label under the parent irene still believes it is on", async () => {
    const user = userEvent.setup();
    const { page, parent } = buildDependency();
    const under = `${page.base}/${parent.id}/overview`;
    const answerParents = refuseParents(page);
    const main = document.createElement('main');

    main.id = DASHBOARD_MAIN_SCROLL_CONTAINER_ID;
    document.body.append(main);
    host = mountUnderHost(under);

    await waitFor(() => expect(pathname()).toBe(page.path));
    answerParents();

    /* The page reads the parents again when the overview is next opened. */
    await press(user, 'vulnerabilities');
    await element('sbom-vulnerabilities');
    await press(user, 'overview');

    main.scrollTop = 300;
    await user.click(control(await nodeRow(parent.id, page.component.id), 'sbom-tree-label'));

    await waitFor(() => expect(pathname()).toBe(under));
    await nodeRow(parent.id, page.component.id);

    expect(host.asked).not.toHaveBeenCalled();
    expect(main.scrollTop).toBe(0);

    await step('back', page.path);
    await element('sbom-tree');
  });

  /* The entry React wrote must name its own address, or irene takes the move for one already made. */
  it("opens the component's own label from an entry irene came Back to", async () => {
    const user = userEvent.setup();
    const { page, parent } = buildDependency();
    const under = `${page.base}/${parent.id}/overview`;
    const answerParents = refuseParents(page);

    host = mountUnderHost(under);
    await waitFor(() => expect(pathname()).toBe(page.path));
    answerParents();

    act(() => host?.asked(page.scan.path));
    await element('sbom-scan-details-page');
    await step('back', page.path);
    await user.click(control(await nodeRow(parent.id, page.component.id), 'sbom-tree-label'));

    await waitFor(() => expect(pathname()).toBe(under));
    expect(host.believes()).toBe(under);
    await element('sbom-component-page');
  });

  it('returns from the scan to the component by Back, on the tab left open, reading it once more', async () => {
    const user = userEvent.setup();
    const page = buildComponentPage();
    const spies = mockComponentPage(page);
    const vulnerabilities = `${page.base}/0/vulnerabilities`;

    host = mountUnderHost(page.path);
    await press(user, 'vulnerabilities');
    await element('sbom-vulnerabilities');

    act(() => host?.asked(page.scan.path));
    await element('sbom-scan-details-page');
    host.asked.mockClear();

    await step('back', vulnerabilities);
    expect(await element('sbom-component-title')).toHaveTextContent(page.component.name);
    await showsTab('vulnerabilities');
    await wait(50);

    expect(query('sbom-scan-details-page')).toBeNull();
    expect(pathname()).toBe(vulnerabilities);
    expect(host.believes()).toBe(vulnerabilities);
    expect(host.asked).not.toHaveBeenCalled();
    expect(spies.component).toHaveBeenCalledTimes(2);
  });

  it('hands a pushed move of the component to another parent to irene', async () => {
    const user = userEvent.setup();
    const { page, parent } = buildDependency();
    const under = `${page.base}/${parent.id}/overview`;

    host = mountUnderHost(page.path);
    await user.click(control(await nodeRow(parent.id, page.component.id), 'sbom-tree-label'));

    await waitFor(() => expect(host?.mounted).toHaveBeenCalledTimes(2));
    expect(host.asked).toHaveBeenCalledExactlyOnceWith(under);
    expect(pathname()).toBe(under);
  });
});
