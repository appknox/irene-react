import { setupApplicationTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { setupBrowserFakes } from 'ember-browser-services/test-support';
import Service from '@ember/service';
import { faker } from '@faker-js/faker';

import { setupRequiredEndpoints } from 'irene/tests/helpers/acceptance-utils';
import { setupReactEmbedStub } from 'irene/tests/helpers/react-embed-utils';

class IntegrationStub extends Service {
  async configure() {}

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

/** The insights' route, which their trail is recorded under. */
export const INSIGHTS = 'authenticated.dashboard.sbom.component-insights';

/** Answers the records the SBOM routes read, and names the addresses the tests open. */
async function setUpComponent() {
  const { organization } = await setupRequiredEndpoints(this.server);

  organization.update({ features: { sbom: true } });

  const scan = this.server.create('sbom-file');

  this.server.create('project', { last_file: this.server.create('file') });
  this.server.create('sbom-scan-summary');

  const project = this.server.create('sbom-project', {
    latest_sb_file: scan.id,
  });

  const [component, other] = this.server.createList('sbom-component', 2, {
    sb_file: scan.id,
  });

  const answerById = (path, collection) =>
    this.server.get(path, (schema, req) =>
      schema[collection].find(req.params.id)?.toJSON()
    );

  answerById('/v2/sb_projects/:id', 'sbomProjects');
  answerById('/v2/sb_files/:id', 'sbomFiles');
  answerById('/v3/projects/:id', 'projects');
  answerById('/v3/files/:id', 'files');
  answerById('/v2/sb_file_component/:id', 'sbomComponents');

  this.server.get('/v2/server_configuration', () => ({ enterprise: false }));

  this.server.get('/v2/sb_projects/:id/sb_files/:fileId/summary', (schema) =>
    schema.sbomScanSummaries.first()?.toJSON()
  );

  this.owner.register('service:integration', IntegrationStub);
  this.owner.register('service:websocket', WebsocketStub);

  const scanAddress = `/dashboard/sbom/apps/${project.id}/scans/${scan.id}`;
  const base = `${scanAddress}/components/${component.id}`;
  const [opened, paged] = faker.helpers.uniqueArray(faker.lorem.slug, 2);

  this.setProperties({
    scanAddress,
    base,
    details: `${base}/0/vulnerabilities`,
    insights: `${base}/0/insights`,
    otherInsights: `${scanAddress}/components/${other.id}/0/insights`,
    opened: `${base}/0/insights?vuln=${opened}`,
    paged: `${base}/0/insights?vuln=${paged}`,
    pagedId: paged,
  });
}

/** The stand-in for the browser's window. */
export const browser = (owner) => owner.lookup('service:browser/window');

/** Writes an address as React does while the reader moves, without telling irene. */
export const writeAddress = (owner, address) => {
  browser(owner).location.href = address;
};

/** The trail as last recorded. */
export const recordedTrail = (owner) =>
  JSON.parse(browser(owner).sessionStorage.getItem('lastBreadcrumbsState'));

/** The address the recorded trail gives a step. */
export const stepAddress = (owner, route) =>
  recordedTrail(owner).items.find(
    (step) => step.route === `authenticated.dashboard.sbom.${route}`
  )?.to;

/** irene's controller for the insights. */
export const insightsController = (owner) =>
  owner.lookup(`controller:${INSIGHTS.replaceAll('.', '/')}`);

/** Leaves an address in the trail, as React does while its insights are unmounted. */
export const leaveInsightsStep = (owner, address) => {
  const { route, items } = recordedTrail(owner);
  const steps = [...items.slice(0, -1), { ...items.at(-1), to: address }];

  browser(owner).sessionStorage.setItem(
    'lastBreadcrumbsState',
    JSON.stringify({ route, items: steps })
  );
};

/** Sets up an app with one scan of two components, and React stubbed. */
export function setupInsightsTests(hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);
  setupBrowserFakes(hooks, { window: true });
  setupReactEmbedStub(hooks);
  hooks.beforeEach(setUpComponent);
}
