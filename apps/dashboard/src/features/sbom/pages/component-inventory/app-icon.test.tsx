import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { ProjectEndpoints } from '@irene/api/services/project';
import { SbomEndpoints } from '@irene/api/services/sbom';

import {
  buildApiSbomInventoryComponent,
  buildApiSbomProject,
  buildProject,
  buildProjectLastFile,
} from '@tests/factories';

import { inventoryPath, openInventory, pressFirstComponent } from '@tests/sbom-component-inventory';
import { setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

const icon = () => document.querySelector('[data-test-sbom-inventory-apps-table] img');

/** Opens the drawer on one app, answered with the icons given, and counts the reads of its project. */
async function openApp(icons: { icon_url: string | null; latest_file_icon_url: string | null }) {
  const app = buildApiSbomProject();
  const lastFile = buildProjectLastFile();
  const readProject = vi.fn();

  const opened = await openInventory(inventoryPath('junit'), {
    inventory: [buildApiSbomInventoryComponent()],
  });

  server.use(
    http.get(buildAPITestURL(SbomEndpoints.inventoryProjects('*')), () =>
      HttpResponse.json({ count: 1, next: null, previous: null, results: [{ ...app, ...icons }] })
    ),
    http.get(buildAPITestURL(ProjectEndpoints.detail(String(app.project))), () => {
      readProject();

      return HttpResponse.json(buildProject({ last_file: lastFile }));
    })
  );

  await pressFirstComponent(opened.user);

  return { lastFile, readProject };
}

describe("an app's icon in the SBOM component inventory drawer", () => {
  it("falls back to the icon of the project's last file when the row has none", async () => {
    const { lastFile } = await openApp({ icon_url: null, latest_file_icon_url: null });

    await waitFor(() => expect(icon()).toHaveAttribute('src', lastFile.icon_url));
  });

  it('is read off the row without a request for the project when the row has one', async () => {
    const latest = buildApiSbomProject().latest_file_icon_url ?? '';
    const { readProject } = await openApp({ icon_url: null, latest_file_icon_url: latest });

    await waitFor(() => expect(icon()).toHaveAttribute('src', latest));
    expect(readProject).not.toHaveBeenCalled();
  });
});
