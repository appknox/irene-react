import { screen } from '@testing-library/react';
import { HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import {
  answerAudits,
  answerComponentWithout,
  buildCveAudit,
  openInsights,
} from '@tests/sbom-component-insights';

import { buildOwnedFinding } from '@tests/factories';
import { buildComponentPage } from '@tests/sbom-component-details';
import { element, query, setUpScanDetailsSession, vulnerable } from '@tests/sbom-scan-details';

setUpScanDetailsSession();

const chip = (key: string) => query('sbom-insights-facts-chip', key);

describe('SbomComponentInsightsPage', () => {
  it('heads the page with the coordinate, without its version, and the status', async () => {
    const component = {
      bom_ref: 'maven::com.fasterxml.jackson.core:jackson-databind:2.9.1',
      version: '2.9.1',
      latest_version: '2.17.0',
      vulnerabilities_count: 1,
    };

    await openInsights(buildComponentPage({ component }));

    const coordinate = await element('sbom-insights-coordinate');

    expect(coordinate).toHaveTextContent('maven::com.fasterxml.jackson.core : jackson-databind');
    expect(coordinate).toHaveClass('font-mono', 'wrap-anywhere');
    expect(query('sbom-component-status', akMT('chipStatus.vulnerable'))).not.toBeNull();
    expect(query('sbom-component-status', akMT('chipStatus.outdated'))).not.toBeNull();
  });

  describe('the component details box', () => {
    it('is closed at first, with the facts as chips, and opens to the summary', async () => {
      const page = buildComponentPage({
        component: {
          is_dependency: true,
          version: '"2.0.0"',
          latest_version: '"1.0.0"',
          licenses: ['MIT', 'Apache-2.0'],
          via: 'okhttp',
        },
      });

      const { user } = await openInsights(page);
      const toggle = await element('sbom-insights-facts-toggle');

      expect(chip('dependency')).toHaveTextContent(akMT('dependencyTypes.transitive'));
      expect(chip('version')).toHaveTextContent('v2.0.0');

      /* As sent, though it is lower: the summary is what reads it as a dash. */
      expect(chip('latest')).toHaveTextContent(
        `${akMT('sbomModule.componentInsights.latest')} 1.0.0`
      );

      expect(chip('license')).toHaveTextContent('MIT, Apache-2.0');

      expect(toggle).toHaveAccessibleName(
        akMT('sbomModule.componentInsights.showComponentDetails')
      );

      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(toggle).not.toHaveAttribute('aria-controls');

      await user.click(toggle);

      const content = await element('sbom-insights-facts-content');

      expect(toggle).toHaveAccessibleName(
        akMT('sbomModule.componentInsights.hideComponentDetails')
      );

      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      expect(toggle).toHaveAttribute('aria-controls', content.id);
      expect(chip('dependency')).toBeNull();
      expect(query('sbom-component-summary-row', 'version')).toHaveTextContent('2.0.0');
      expect(query('sbom-insights-page')).not.toHaveTextContent('okhttp');

      await user.click(toggle);

      expect(query('sbom-insights-facts-content')).toBeNull();
      expect(chip('dependency')).not.toBeNull();
    });

    it('has a chip only for what the component has', async () => {
      await openInsights(
        buildComponentPage({ component: { version: '', latest_version: '', licenses: [] } })
      );

      expect(chip('dependency')).toHaveTextContent(akMT('dependencyTypes.direct'));
      expect(document.querySelectorAll('[data-test-sbom-insights-facts-chip]')).toHaveLength(1);
    });
  });

  it.each([
    ['null', null],
    ['nothing', undefined],
  ])('opens when the server sends %s for the licences', async (_, licenses) => {
    const page = buildComponentPage();

    await openInsights(page, { handlers: [answerComponentWithout(page, { licenses })] });

    expect(chip('dependency')).not.toBeNull();
    expect(chip('license')).toBeNull();
  });

  it('opens when the server sends null for every field it may leave out', async () => {
    const page = buildComponentPage();
    const audit = buildCveAudit({}, { reachability: buildOwnedFinding() });

    const nameless = answerComponentWithout(page, {
      licenses: null,
      via: null,
      via_version: null,
      bom_ref: null,
      version: null,
      latest_version: null,
      author: null,
    });

    const bare = answerAudits(() =>
      HttpResponse.json({
        count: 1,
        next: null,
        previous: null,
        results: [
          {
            ...audit,
            versions: null,
            sb_vulnerability: { ...audit.sb_vulnerability, source_url: null, severity: null },
          },
        ],
      })
    );

    const { user } = await openInsights(page, { handlers: [nameless, bare] });

    expect(await element('sbom-insights-coordinate')).toHaveTextContent(page.component.name);

    expect(await element('sbom-insights-vulnerability-severity')).toHaveTextContent(
      akMT('unknown')
    );

    await user.click(await element('sbom-insights-facts-toggle'));

    expect(await element('sbom-insights-facts-content')).toBeVisible();
  });

  it('counts the reachability in a card of its own, not in the summary', async () => {
    const { reachability } = vulnerable();
    const { user } = await openInsights(buildComponentPage({ component: { reachability } }));
    const card = await element('sbom-insights-reachability');

    expect(card).toHaveTextContent(akMT('sbomModule.componentInsights.reachabilityOverview'));

    expect(query('sbom-component-reachability-count', 'path-found')).toHaveTextContent(
      String(reachability?.path_found_count)
    );

    await user.click(await element('sbom-insights-facts-toggle'));
    await element('sbom-insights-facts-content');

    expect(query('sbom-component-summary-row', 'reachability')).toBeNull();

    expect(document.querySelectorAll('[data-test-sbom-component-reachability-count]')).toHaveLength(
      4
    );
  });

  it.each([
    ['there is no record', null],
    [
      'nothing was decided',
      { verdict: 'UNKNOWN', path_found_count: 0, unknown_count: 1, advisory_count: 1 },
    ],
  ])('has no reachability card when %s', async (_, reachability) => {
    await openInsights(buildComponentPage({ component: { reachability } }));

    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeVisible();
    expect(query('sbom-insights-reachability')).toBeNull();
  });
});
