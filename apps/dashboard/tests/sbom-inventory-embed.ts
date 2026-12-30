import { http, HttpResponse } from 'msw';

import { SbomEndpoints } from '@irene/api/services/sbom';

import { buildApiSbomInventoryComponent, buildApiSbomProject } from '@tests/factories';
import { buildComponentPage, mockComponentPage } from '@tests/sbom-component-details';
import { overviewOf } from '@tests/sbom-component-inventory';
import { buildAPITestURL, server } from '@tests/server';

/** A component that every search finds, held by one app, and the requests of the whole module. */
export function answerInventory() {
  const found = buildApiSbomInventoryComponent();

  const page = buildComponentPage({
    component: { bom_ref: found.bom_ref, version: found.version },
  });

  page.scan.components = [page.component];

  const app = buildApiSbomProject({
    id: page.scan.project.id,
    latest_sb_file: page.scan.file.id,
  });

  const spies = mockComponentPage(page);
  const searches: string[] = [];

  const pageOf = (result: unknown) =>
    HttpResponse.json({ count: 1, next: null, previous: null, results: [result] });

  server.use(
    http.get(buildAPITestURL(SbomEndpoints.inventoryProjects('*')), () => pageOf(app)),
    http.get(buildAPITestURL(SbomEndpoints.inventory()), ({ request }) => {
      searches.push(new URL(request.url).searchParams.get('q') ?? '');

      return pageOf(found);
    })
  );

  const overview = overviewOf(page.scan.project.id, page.scan.file.id, page.component.id);

  return { found, page, spies, searches, overview };
}
