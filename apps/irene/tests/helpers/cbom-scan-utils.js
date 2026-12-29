import Service from '@ember/service';

import { ReachabilityScanStatus, SbomScanStatus } from 'irene/models/sbom-file';
import { setupRequiredEndpoints } from 'irene/tests/helpers/acceptance-utils';

class IntegrationStub extends Service {
  async configure(user) {
    this.currentUser = user;
  }

  isPendoEnabled() {
    return false;
  }

  isCrispEnabled() {
    return false;
  }
}

class WebsocketStub extends Service {
  async connect() {}

  async configure() {}
}

/**
 * Serves one app whose file has been scanned for its SBOM and its CBOM, with the address of that
 * scan in `this.scanUrl`, and the organization in `this.organization`.
 */
export function setupCbomScan(hooks) {
  hooks.beforeEach(async function () {
    const { organization } = await setupRequiredEndpoints(this.server);

    organization.update({ features: { sbom: true, cbom: true } });

    this.owner.register('service:integration', IntegrationStub);
    this.owner.register('service:websocket', WebsocketStub);

    const file = this.server.create('file');

    const project = this.server.create('project', {
      id: file.id,
      last_file: file,
    });

    const sbomFile = this.server.create('sbom-file', {
      file: file.id,
      status: SbomScanStatus.COMPLETED,

      // Without it the page has no use for `tab`, and drops it from the url.
      reachability_status: ReachabilityScanStatus.COMPLETED,
      is_outdated: false,
    });

    const sbomProject = this.server.create('sbom-project', {
      project: file.id,
      latest_sb_file: sbomFile.id,
    });

    this.server.create('sbom-scan-summary');

    this.server.get('/v2/server_configuration', () => ({ enterprise: false }));

    this.server.get('/v2/sb_projects/:id', (schema, req) =>
      schema.sbomProjects.find(req.params.id)?.toJSON()
    );

    this.server.get('/v2/sb_files/:id', (schema, req) =>
      schema.sbomFiles.find(req.params.id)?.toJSON()
    );

    this.server.get('/v3/projects/:id', (schema, req) =>
      schema.projects.find(req.params.id).toJSON()
    );

    this.server.get('/v3/files/:id', (schema, req) =>
      schema.files.find(req.params.id)?.toJSON()
    );

    this.server.get('/v2/sb_projects/:id/sb_files/:fileId/summary', (schema) =>
      schema.sbomScanSummaries.first()?.toJSON()
    );

    this.server.get('/v2/sb_files/:id/sb_file_components', () => ({
      count: 0,
      next: null,
      previous: null,
      results: [],
    }));

    this.server.get('/v2/sb_files/:id/sb_file_components/ai_summary', () => ({
      total: 0,
      by_type: {},
      aibom_supported: true,
    }));

    this.server.get('/v2/sb_files/:id/crypto_assets/summary', () => ({
      scan_status: 'completed',
      total: 1,
    }));

    this.scanUrl = `/dashboard/sbom/apps/${sbomProject.id}/scans/${sbomFile.id}`;
    this.organization = organization;
    this.sbomFileId = String(sbomFile.id);
    this.packageName = project.package_name;
  });
}
