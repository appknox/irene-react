import { click, currentURL, settled } from '@ember/test-helpers';
import { t } from 'ember-intl/test-support';

import {
  browser,
  setupInsightsTests,
} from 'irene/tests/helpers/sbom-insights-embed-utils';

/** The apps list's address without a filter. */
export const APPS = '/dashboard/sbom/apps';

/** An address with query params, a text written as React's router writes it. */
export const withParams = (address, params) =>
  `${address}?${new URLSearchParams(params)}`;

/** The query params of an address, by name. */
export const paramsOf = (address) =>
  Object.fromEntries(new URL(address, 'https://irene.test').searchParams);

/** The query params of the address irene is on. */
export const currentParams = () => paramsOf(currentURL());

/** Leaves a list's address for irene, as React does ahead of Back and Forward. */
export const leaveList = (owner, address) =>
  browser(owner).sessionStorage.setItem('irene:sbom-list-left', address);

/** Whether each screen mounted so far has been taken down. */
export const takenDown = (screens) => screens.map((screen) => screen.destroyed);

/** Presses "SCA" in the sidebar. */
export const pressSca = () =>
  click(`[data-test-side-menu-item="${t('SBOM')}"] a`);

/** Opens an app's past analyses as a link of irene's that names no page does. */
export async function openPastAnalysesBare(owner, projectId) {
  owner
    .lookup('service:router')
    .transitionTo('authenticated.dashboard.sbom.app-scans', projectId);

  await settled();
}

/** Sets up two apps with a scan each, the first with components, and React stubbed. */
export function setupListTests(hooks) {
  setupInsightsTests(hooks);

  hooks.beforeEach(function () {
    const [app] = this.server.schema.sbomProjects.all().models;
    const otherScan = this.server.create('sbom-file');

    this.server.create('project', { last_file: this.server.create('file') });

    const otherApp = this.server.create('sbom-project', {
      latest_sb_file: otherScan.id,
    });

    this.setProperties({
      app,
      otherApp,
      pastAnalyses: `${APPS}/${app.id}/scans`,
      otherPastAnalyses: `${APPS}/${otherApp.id}/scans`,
      otherScanAddress: `${APPS}/${otherApp.id}/scans/${otherScan.id}`,
    });
  });
}
