import { faker } from '@faker-js/faker';
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildApiSbomComponent,
  buildApiSbomFile,
  buildApiSbomInventoryComponent,
  buildApiSbomProject,
} from '@tests/factories';

import {
  answerAppRecords,
  answerLookup,
  appRows,
  componentPageOf,
  INVENTORY,
  inventoryPath,
  openApps,
  openInventory,
  overviewOf,
  pressFirstComponent,
  sameAs,
  searchBox,
} from '@tests/sbom-component-inventory';

import { rateLimitToasts } from '@tests/rate-limit';
import { buildComponentPage, mockComponentPage } from '@tests/sbom-component-details';
import { trailSteps } from '@tests/sbom-component-insights';
import { element, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

const NOT_FOUND = () => akMT('sbomModule.componentInventory.componentNotFoundInApp');

const watchErrors = () => vi.spyOn(akNotify, 'error').mockReturnValue('');

describe('opening an app from the SBOM component inventory', () => {
  it("opens the component in the app's latest scan, under no parent", async () => {
    const component = buildApiSbomInventoryComponent();
    const found = sameAs(component);
    const app = buildApiSbomProject();
    const opened = await openApps(component, [app], [buildApiSbomComponent(), found]);

    await opened.user.click(appRows()[0]);

    await waitFor(() =>
      expect(opened.router.state.location.pathname).toBe(
        overviewOf(app.id, app.latest_sb_file, found.id)
      )
    );

    const [[lookup]] = opened.spies.fileComponents.mock.calls;

    expect(Object.fromEntries(lookup.params)).toEqual({
      q: component.component_name,
      limit: '100',
      offset: '0',
    });
  });

  it('reads the scan off the latest file the server embeds', async () => {
    const component = buildApiSbomInventoryComponent({ component_name: '' });
    const found = sameAs(component);
    const file = buildApiSbomFile();
    const app = buildApiSbomProject({ latest_sb_file_detail: file });
    const opened = await openApps(component, [app], [found]);

    await opened.user.click(appRows()[0]);

    await waitFor(() =>
      expect(opened.router.state.location.pathname).toBe(overviewOf(app.id, file.id, found.id))
    );

    /* A component without a component name is looked up by its name. */
    expect(opened.spies.fileComponents.mock.calls[0][0].params.get('q')).toBe(component.name);
  });

  it("opens a past scan under the project's own id, as irene does", async () => {
    const component = buildApiSbomInventoryComponent();
    const found = sameAs(component);
    const app = buildApiSbomProject({ sb_file: faker.number.int({ min: 10_000, max: 99_999 }) });
    const opened = await openApps(component, [app], [found]);

    await opened.user.click(await element('sbom-inventory-history'));

    await waitFor(() =>
      expect(opened.spies.inventoryProjects.mock.calls.at(-1)?.[0].params.has('history')).toBe(true)
    );

    await waitFor(() => expect(appRows()).toHaveLength(1));
    await opened.user.click(appRows()[0]);

    await waitFor(() =>
      expect(opened.router.state.location.pathname).toBe(
        overviewOf(app.project, app.sb_file, found.id)
      )
    );
  });

  it('prefers the component of the same version, and reads past the quotes of the scan', async () => {
    const component = buildApiSbomInventoryComponent({ version: ' 1.2.3 ' });
    const other = sameAs(component, { version: '9.9.9' });
    const exact = sameAs(component, { version: '"1.2.3"' });
    const opened = await openApps(component, [buildApiSbomProject()], [other, exact]);

    await opened.user.click(appRows()[0]);

    await waitFor(() =>
      expect(opened.router.state.location.pathname).toContain(`/components/${exact.id}/0/overview`)
    );
  });

  it('looks up a component whose version the server leaves out', async () => {
    const notify = watchErrors();
    const component = buildApiSbomInventoryComponent();
    const other = sameAs(component);
    const exact = sameAs(component, { version: '' });
    const opened = await openInventory(INVENTORY, { inventoryProjects: [buildApiSbomProject()] });

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.inventory()), () =>
        HttpResponse.json({
          count: 1,
          next: null,
          previous: null,
          results: [{ ...component, version: null, latest_version: null, component_type: null }],
        })
      )
    );

    answerAppRecords();
    answerLookup(() => componentPageOf([other, exact]));

    await opened.user.type(await searchBox(), 'junit');
    await pressFirstComponent(opened.user);
    await waitFor(() => expect(appRows()).toHaveLength(1));
    await opened.user.click(appRows()[0]);

    await waitFor(() =>
      expect(opened.router.state.location.pathname).toContain(`/components/${exact.id}/0/overview`)
    );

    expect(notify).not.toHaveBeenCalled();
  });

  it('opens the first of the same reference when no version matches', async () => {
    const component = buildApiSbomInventoryComponent({ version: '1.2.3' });
    const first = sameAs(component, { version: '8.8.8' });
    const second = sameAs(component, { version: '9.9.9' });

    const opened = await openApps(
      component,
      [buildApiSbomProject()],
      [buildApiSbomComponent(), first, second]
    );

    await opened.user.click(appRows()[0]);

    await waitFor(() =>
      expect(opened.router.state.location.pathname).toContain(`/components/${first.id}/0/overview`)
    );
  });

  it('reads past the first hundred for a common name, and stops at the exact match', async () => {
    const component = buildApiSbomInventoryComponent();
    const exact = sameAs(component);
    const opened = await openApps(component, [buildApiSbomProject()]);
    const offsets: (string | null)[] = [];

    const pages = [
      [sameAs(component, { version: '0.0.0-other' }), buildApiSbomComponent()],
      [buildApiSbomComponent(), exact],
      [buildApiSbomComponent()],
    ];

    answerLookup(({ params }) => {
      offsets.push(params.get('offset'));

      return componentPageOf(pages[offsets.length - 1] ?? [], 5);
    });

    await opened.user.click(appRows()[0]);

    await waitFor(() =>
      expect(opened.router.state.location.pathname).toContain(`/components/${exact.id}/0/overview`)
    );

    expect(offsets).toEqual(['0', '2']);
  });

  it('says when the scan does not hold the component, ending at an empty page', async () => {
    const notify = watchErrors();
    const component = buildApiSbomInventoryComponent();
    const opened = await openApps(component, [buildApiSbomProject()]);
    const lookup = vi.fn();

    answerLookup(({ params }) => {
      lookup();

      /* A count that is never reached must not keep the lookup going. */
      return componentPageOf(params.get('offset') === '0' ? [buildApiSbomComponent()] : [], 500);
    });

    await opened.user.click(appRows()[0]);

    await waitFor(() => expect(notify).toHaveBeenCalledWith(NOT_FOUND()));
    expect(lookup).toHaveBeenCalledTimes(2);
    expect(opened.router.state.location.pathname).toBe(INVENTORY);
  });

  it.each([
    ["the server's reason", { detail: 'Refused' }, (): string => 'Refused'],
    ['the retry message when it gives none', null, (): string => akMT('pleaseTryAgain')],
  ])('shows %s when the lookup is refused', async (_, body, message) => {
    const notify = watchErrors();
    const opened = await openApps(buildApiSbomInventoryComponent(), [buildApiSbomProject()]);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.fileComponents('*')), () =>
        HttpResponse.json(body, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    await opened.user.click(appRows()[0]);

    await waitFor(() => expect(notify).toHaveBeenCalledWith(message()));
    expect(opened.router.state.location.pathname).toBe(INVENTORY);
  });

  it('leaves a rate limit to the countdown', async () => {
    const notify = watchErrors();
    const asked = vi.fn();
    const opened = await openApps(buildApiSbomInventoryComponent(), [buildApiSbomProject()]);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.fileComponents('*')), () => {
        asked();

        return HttpResponse.json(null, { status: HTTP_STATUS_CODES.TOO_MANY_REQUESTS });
      })
    );

    await opened.user.click(appRows()[0]);

    await waitFor(() => expect(asked).toHaveBeenCalled());
    await waitFor(() => expect(opened.queryClient.isFetching()).toBe(0));
    await waitFor(() => expect(rateLimitToasts(notify).hasCountdown).toBe(true));
    expect(rateLimitToasts(notify).others).toEqual([]);
    expect(opened.router.state.location.pathname).toBe(INVENTORY);
  });

  it('does nothing for an app without a scan', async () => {
    const notify = watchErrors();
    const app = buildApiSbomProject({ latest_sb_file: null });
    const opened = await openApps(buildApiSbomInventoryComponent(), [app]);

    await opened.user.click(appRows()[0]);

    expect(opened.spies.fileComponents).not.toHaveBeenCalled();
    expect(opened.router.state.location.pathname).toBe(INVENTORY);
    expect(notify).not.toHaveBeenCalled();
  });

  it('opens an app from the keyboard', async () => {
    const component = buildApiSbomInventoryComponent();
    const found = sameAs(component);
    const opened = await openApps(component, [buildApiSbomProject()], [found]);

    appRows()[0].focus();
    await opened.user.keyboard('{Enter}');

    await waitFor(() =>
      expect(opened.router.state.location.pathname).toContain(`/components/${found.id}/`)
    );
  });
});

describe('the trail of a component opened from the SBOM component inventory', () => {
  it('goes on from the inventory, not from the scan', async () => {
    const inventoryComponent = buildApiSbomInventoryComponent();

    const target = buildComponentPage({
      component: { bom_ref: inventoryComponent.bom_ref, version: inventoryComponent.version },
    });

    target.scan.components = [target.component];

    const app = buildApiSbomProject({
      id: target.scan.project.id,
      latest_sb_file: target.scan.file.id,
    });

    const opened = await openApps(inventoryComponent, [app]);

    mockComponentPage(target);
    await opened.user.click(appRows()[0]);
    await element('sbom-component-page');

    expect(opened.router.state.location.pathname).toBe(target.path);

    expect(trailSteps()).toEqual([
      akMT('sbomModule.scaBreadcrumbTitle'),
      akMT('sbomModule.allComponents'),
      akMT('sbomModule.componentDetails'),
    ]);

    const trail = within(screen.getByRole('navigation', { name: 'Breadcrumb' }));

    expect(
      trail.getByRole('link', { name: akMT('sbomModule.scaBreadcrumbTitle') })
    ).toHaveAttribute('href', '/dashboard/sbom/apps');

    expect(trail.getByRole('link', { name: akMT('sbomModule.allComponents') })).toHaveAttribute(
      'href',
      inventoryPath(inventoryComponent.component_name)
    );
  });
});
