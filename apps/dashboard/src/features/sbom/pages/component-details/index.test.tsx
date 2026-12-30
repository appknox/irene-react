import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { SBOM_REACHABILITY_SCAN_STATUS, SbomEndpoints } from '@irene/api/services/sbom';
import { akMT } from '@irene/translations/intl';

import {
  buildComponentPage,
  mockComponentPage,
  openComponent,
} from '@tests/sbom-component-details';

import { buildApiSbomAiComponent, buildApiSbomComponent } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

const row = (key: string) => query('sbom-component-summary-row', key);

const rowValue = (key: string) =>
  row(key)?.querySelector('[data-test-sbom-component-summary-value]');

const rowKeys = () =>
  Array.from(document.querySelectorAll('[data-test-sbom-component-summary-row]'), (node) =>
    node.getAttribute('data-test-sbom-component-summary-row')
  );

describe('SbomComponentDetailsPage', () => {
  it('heads the page with the bom-ref up to its last colon and the name', async () => {
    const page = buildComponentPage({ component: { bom_ref: 'maven:org.group:artifact' } });

    await openComponent(page);

    expect((await element('sbom-component-title')).textContent).toBe(
      `maven:org.group  :  ${page.component.name}`
    );
  });

  it('offers the vulnerabilities tab only for a component that is not an ML model', async () => {
    const page = buildComponentPage();
    const { unmount } = await openComponent(page);

    expect(await element('sbom-component-tab', 'vulnerabilities')).toHaveAttribute(
      'href',
      `${page.base}/0/vulnerabilities`
    );

    expect(query('sbom-component-tab', 'overview')).toHaveAttribute('aria-selected', 'true');
    unmount();

    await openComponent(buildComponentPage({ component: { type: 'machine-learning-model' } }));

    expect(query('sbom-component-tab', 'overview')).not.toBeNull();
    expect(query('sbom-component-tab', 'vulnerabilities')).toBeNull();
  });

  it('shows a dash for the type of a component the server sends without one', async () => {
    const page = buildComponentPage();
    const { path, component } = page;

    mockComponentPage(page);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.component('*')), () =>
        HttpResponse.json({ ...component, type: null })
      )
    );

    await renderAtRoute(path);

    expect(await element('sbom-component-title')).toHaveTextContent(component.name);
    expect(rowValue('type')).toHaveTextContent('-');
  });

  it('lists type, dependency type, version, latest version, author, licences and locations "first (+N more)" when present', async () => {
    const locations = ['lib/a.so', 'lib/b.so', 'lib/c.so'];

    const page = buildComponentPage({
      component: {
        ...buildApiSbomAiComponent({ type: 'library', ai_artifact_class: 'library' }),
        is_dependency: true,
        version: '"1.0.0"',
        latest_version: '2.0.0',
        evidence: { occurrences: { location: locations } },
      },
    });

    const { user } = await openComponent(page);
    const { component } = page;

    expect(rowKeys()).toEqual([
      'type',
      'dependency-type',
      'version',
      'latest-version',
      'status',
      'author',
      'license',
      'locations',
      'family',
      'purpose',
    ]);

    expect(rowValue('type')).toHaveTextContent('Library');
    expect(rowValue('dependency-type')).toHaveTextContent(akMT('dependencyTypes.transitive'));
    expect(rowValue('version')).toHaveTextContent('1.0.0');
    expect(rowValue('latest-version')).toHaveTextContent('2.0.0');
    expect(rowValue('author')).toHaveTextContent(component.author);
    expect(rowValue('license')).toHaveTextContent(component.licenses.join(', '));

    expect(rowValue('locations')).toHaveTextContent(
      `lib/a.so ${akMT('sbomModule.foundInMore', { count: 2 })}`
    );

    await user.hover(await element('sbom-component-locations-info'));

    expect((await element('sbom-component-locations-list')).textContent).toBe(locations.join('\n'));
  });

  it('leaves out the rows a component has nothing for, and reads an older latest version as "-"', async () => {
    const page = buildComponentPage({
      component: {
        version: '2.0.0',
        latest_version: '1.0.0',
        author: '',
        licenses: [],
        type: '',
      },
    });

    await openComponent(page);

    expect(rowKeys()).toEqual(['type', 'dependency-type', 'version', 'latest-version', 'status']);
    expect(rowValue('type')).toHaveTextContent('-');
    expect(rowValue('dependency-type')).toHaveTextContent(akMT('dependencyTypes.direct'));
    expect(rowValue('latest-version')).toHaveTextContent('-');
  });

  it('shows the reference link only for an ML model, and family, purpose and identification method only for AI components', async () => {
    const page = buildComponentPage({
      component: buildApiSbomAiComponent({ ai_model_identification_confidence: 'verified' }),
    });

    await openComponent(page);
    const { component } = page;
    const link = await element('sbom-component-reference-link');

    expect(rowValue('type')).toHaveTextContent(akMT('sbomModule.mlModel'));
    expect(link).toHaveAttribute('href', component.external_references?.website[0]);
    expect(link).toHaveAttribute('target', '_blank');
    expect(rowValue('family')).toHaveTextContent(component.ai_model_name);
    expect(rowValue('purpose')).toHaveTextContent(component.ai_purpose);

    expect(rowValue('identification')).toHaveTextContent(
      akMT('sbomModule.modelIdentifiedVerified')
    );

    expect(rowValue('locations')?.textContent).toBe(component.evidence?.occurrences.location[0]);
    expect(query('sbom-component-locations-info')).toBeNull();
  });

  it('words a heuristic identification', async () => {
    await openComponent(buildComponentPage({ component: buildApiSbomAiComponent() }));

    expect(rowValue('identification')).toHaveTextContent(
      akMT('sbomModule.modelIdentifiedHeuristic')
    );
  });

  it('words a platform managed capability by its class, with no link or method', async () => {
    const component = buildApiSbomComponent({
      is_ai_component: true,
      ai_artifact_class: 'platform_managed_ai',
    });

    await openComponent(buildComponentPage({ component }));

    expect(rowValue('type')).toHaveTextContent(akMT('sbomModule.aiTypeLabel.platformManagedAi'));
    expect(row('reference-link')).toBeNull();
    expect(row('identification')).toBeNull();
    expect(row('family')).toBeNull();
  });

  it.each([
    ['javascript:alert(1)', 'javascript:alert(1)'],
    [undefined, '-'],
  ])('shows the reference %s as plain text', async (website, shown) => {
    const component = buildApiSbomAiComponent({
      external_references: website ? { website: [website] } : null,
    });

    await openComponent(buildComponentPage({ component }));

    expect(rowValue('reference-link')).toHaveTextContent(shown);
    expect(query('sbom-component-reference-link')).toBeNull();
  });

  it('counts each kind of reachability finding, muting a count of zero', async () => {
    const reachability = {
      verdict: 'REACHABLE',
      path_found_count: 3,
      potential_count: 2,
      unknown_count: 1,
      advisory_count: 6,
    };

    await openComponent(buildComponentPage({ component: { reachability } }));

    const count = (key: string) => query('sbom-component-reachability-count', key);

    expect(count('path-found')).toHaveTextContent(`${akMT('sbomModule.reachability.pathFound')}3`);
    expect(count('potential')).toHaveTextContent('2');
    expect(count('unknown')).toHaveTextContent('1');
    expect(count('no-path-found')).toHaveTextContent('0');
    expect(count('no-path-found')).toHaveAttribute('data-muted', 'true');
    expect(count('path-found')).toHaveAttribute('data-muted', 'false');
  });

  it('shows the dependency tree only when the component is not an ML model and the file is not outdated', async () => {
    const first = await openComponent(buildComponentPage());

    expect(await element('sbom-tree-header')).toHaveTextContent(/\S/);
    expect(query('sbom-component-tree-title')).toHaveTextContent(akMT('dependencyTree'));
    first.unmount();

    const second = await openComponent(
      buildComponentPage({ component: { type: 'machine-learning-model' } })
    );

    await waitFor(() => expect(second.spies.componentParents).toHaveBeenCalled());
    expect(query('sbom-component-tree')).toBeNull();
    second.unmount();

    const third = await openComponent(buildComponentPage({ file: { is_outdated: true } }));

    await waitFor(() => expect(third.spies.componentParents).toHaveBeenCalled());
    expect(query('sbom-component-tree')).toBeNull();
  });

  it('trails SCA > All components & vulnerabilities (<name>) > Component details', async () => {
    const page = buildComponentPage();

    await openComponent(page);

    const trail = await screen.findByRole('navigation', { name: 'Breadcrumb' });
    const { lastFile, path } = page.scan;
    const parentTitle = `${akMT('sbomModule.allComponentsAndVulnerabilities')} (${lastFile.name})`;

    expect(within(trail).getByText(akMT('sbomModule.scaBreadcrumbTitle'))).toBeInTheDocument();
    expect(within(trail).getByText(akMT('sbomModule.componentDetails'))).toBeInTheDocument();

    expect(within(trail).getByRole('link', { name: parentTitle })).toHaveAttribute(
      'href',
      `${path}?tab=complete`
    );
  });

  it('returns to the scan on its Complete view from the trail', async () => {
    const page = buildComponentPage({
      file: { reachability_status: SBOM_REACHABILITY_SCAN_STATUS.COMPLETED },
    });

    const { user, router } = await openComponent(page);
    const trail = await screen.findByRole('navigation', { name: 'Breadcrumb' });

    const title = `${akMT('sbomModule.allComponentsAndVulnerabilities')} (${page.scan.lastFile.name})`;

    await user.click(within(trail).getByRole('link', { name: title }));
    await element('sbom-scan-details-page');

    expect(router.state.location.pathname).toBe(page.scan.path);
    expect(router.state.location.search).toMatchObject({ tab: 'complete' });
  });
});
