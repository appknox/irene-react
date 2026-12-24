import { waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  element,
  mockScan,
  openScan,
  query,
  setUpScanDetailsSession,
} from '@tests/sbom-scan-details';

import { sbomKeys } from '@/features/sbom/queries/sbom';
import { buildApiSbomAiComponent, buildApiSbomAiSummary } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { aiRows, buildAiScan, openAiBom } from '@tests/sbom-ai-bom';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

const unsupported = () => buildApiSbomAiSummary({ total: 0, by_type: {}, aibom_supported: false });

const items = () => [
  ...document.querySelectorAll('[data-test-sbom-scan-ai-bom] [data-test-sbom-summary-bar-item]'),
];

describe('AI-BOM new feature prompt and empty states', () => {
  it('prompts about the new feature when the scan predates AI detection and nothing is filtered', async () => {
    await openAiBom(buildAiScan(), { summary: unsupported() });

    expect(await element('sbom-ai-bom-new-feature-title')).toHaveTextContent(
      akMT('sbomModule.aiBomNewFeatureEmptyText.title')
    );

    expect(query('sbom-ai-bom-new-feature-description')).toHaveTextContent(
      akMT('sbomModule.aiBomNewFeatureEmptyText.description')
    );

    expect(items()).toHaveLength(0);
    expect(query('sbom-scan-search')).toBeNull();
    expect(query('sbom-list-state')).toBeNull();
  });

  it('shows the generic empty state, without a description, when the scan supports AI detection', async () => {
    await openAiBom(buildAiScan(), {
      summary: buildApiSbomAiSummary({ total: 0, by_type: {} }),
    });

    const title = await element('sbom-list-state-empty-title');

    expect(title).toHaveTextContent(akMT('sbomModule.componentListEmptyText.title'));
    expect(title.tagName).toBe('H6');
    expect(query('sbom-list-state-empty-description')).toBeNull();
    expect(query('sbom-ai-bom-new-feature-title')).toBeNull();
    expect(query('ak-pagination')).toBeNull();
  });

  it('counts a summary that failed as supporting AI detection', async () => {
    await openAiBom(buildAiScan(), { summary: null });

    expect(await element('sbom-list-state-empty-title')).toBeInTheDocument();
    expect(query('sbom-ai-bom-new-feature-title')).toBeNull();
  });

  it('lists the components of a scan that predates AI detection but has some', async () => {
    const component = buildApiSbomAiComponent();

    await openAiBom(buildAiScan([component]), { summary: unsupported() });

    await waitFor(() => expect(aiRows()).toHaveLength(1));
    expect(query('sbom-ai-bom-new-feature-title')).toBeNull();
  });

  it.each(['&component_query=abc', '&ai_artifact_class=model'])(
    'shows no matches under the head, not the prompt, for %s',
    async (search) => {
      await openAiBom(buildAiScan(), { summary: unsupported(), search });

      expect(await element('sbom-ai-bom-no-matches')).toHaveTextContent(
        akMT('sbomModule.noComponentsFoundFilter')
      );

      expect(document.querySelector('[data-test-sbom-ai-bom-table] thead')).not.toBeNull();
      expect(document.body).toHaveTextContent(akMT('sbomModule.aiBomComponents'));
      expect(query('sbom-ai-bom-new-feature-title')).toBeNull();
    }
  );

  it('does not count the SBOM filters left in the address, though they are sent', async () => {
    const { spies } = await openAiBom(buildAiScan(), {
      summary: unsupported(),
      search: `&component_type=${ENUMS.SBOM_COMPONENT_TYPE.LIBRARY}&is_dependency=true&reachability=confirmed`,
    });

    await element('sbom-ai-bom-new-feature-title');

    const sent = Object.fromEntries(spies.fileComponents.mock.calls.at(-1)?.[0].params ?? []);

    expect(sent).toMatchObject({
      component_type: 'library',
      is_dependency: 'true',
      reachability: 'confirmed',
    });
  });

  it.each([
    ['summary', SbomEndpoints.aiSummary('*')],
    ['list', SbomEndpoints.fileComponents('*')],
  ])('shows loading, not an empty state, until the %s is read', async (_name, endpoint) => {
    const scan = buildAiScan();
    mockScan(scan, { aiSummary: unsupported() });

    server.use(
      http.get(buildAPITestURL(endpoint), async () => {
        await delay('infinite');

        return HttpResponse.json({});
      })
    );

    await renderAtRoute(`${scan.path}?is_ai_component=true`);

    const state = await element('sbom-list-state');

    await delay(100);

    expect(state).toHaveAttribute('aria-busy', 'true');
    expect(query('sbom-ai-bom-new-feature-title')).toBeNull();
    expect(query('sbom-list-state-empty-title')).toBeNull();
  });

  it('waits for a summary cached as failed to be read again before saying what an empty list is', async () => {
    const scan = buildAiScan();
    const { user, queryClient } = await openScan(scan, '?view_type=list');

    let answer = () => {};

    const held = new Promise<void>((resolve) => {
      answer = resolve;
    });

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.aiSummary('*')), async () => {
        await held;

        return HttpResponse.json(unsupported());
      })
    );

    queryClient.setQueryData(sbomKeys.aiSummary(scan.file.id), null);
    await user.click(await element('sbom-scan-tab', 'aibom'));
    await element('sbom-scan-ai-bom');
    await waitFor(() => expect(queryClient.isFetching()).toBe(1));

    expect(query('sbom-list-state')).toHaveAttribute('aria-busy', 'true');
    expect(query('sbom-list-state-empty-title')).toBeNull();
    expect(query('sbom-ai-bom-new-feature-title')).toBeNull();

    answer();

    expect(await element('sbom-ai-bom-new-feature-title')).toBeInTheDocument();
  });
});

describe('AI-BOM summary bar', () => {
  it('shows the total and only the AI types with a count above zero, summing tokenizer, config and supporting', async () => {
    const summary = buildApiSbomAiSummary({
      by_type: {
        supporting: 1,
        model: 2,
        library: 0,
        tokenizer: 3,
        runtime_reference: 4,
        config: 5,
        platform_managed_ai: 6,
        cloud_endpoint: 7,
      },
    });

    await openAiBom(buildAiScan(), { summary });

    const { by_type: byType } = summary;

    const expected = [
      [akMT('sbomModule.totalComponents'), summary.total],
      [akMT('sbomModule.aiTypeLabel.model'), byType.model],
      [akMT('sbomModule.aiTypeLabel.cloudEndpoint'), byType.cloud_endpoint],
      [akMT('sbomModule.aiTypeLabel.platformManagedAi'), byType.platform_managed_ai],
      [akMT('sbomModule.aiTypeLabel.runtimeModelReference'), byType.runtime_reference],
      [akMT('sbomModule.supportingArtifact'), byType.supporting + byType.tokenizer + byType.config],
    ];

    await waitFor(() =>
      expect(items().map((item) => item.textContent)).toEqual(
        expected.map(([label, value]) => `${label}-${value}`)
      )
    );

    const dividers = items().map((item) => item.querySelectorAll('[data-slot="divider"]').length);

    expect(dividers).toEqual([1, 1, 1, 1, 1, 0]);
  });

  it('shows a total of 0 and no types until the counts are read', async () => {
    const scan = buildAiScan();
    mockScan(scan);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.aiSummary('*')), async () => {
        await delay('infinite');

        return HttpResponse.json({});
      })
    );

    await renderAtRoute(`${scan.path}?is_ai_component=true`);
    await element('sbom-scan-ai-bom');

    expect(items().map((item) => item.textContent)).toEqual([
      `${akMT('sbomModule.totalComponents')}-0`,
    ]);
  });

  it('reads the counts each time the tab is opened, and not when the list is narrowed', async () => {
    const { user, spies } = await openAiBom(buildAiScan([buildApiSbomAiComponent()]));

    await waitFor(() => expect(spies.aiSummary).toHaveBeenCalledTimes(1));

    await user.type(await element('sbom-scan-search'), 'abc');

    await waitFor(() =>
      expect(spies.fileComponents.mock.calls.at(-1)?.[0].params.get('q')).toBe('abc')
    );

    expect(spies.aiSummary).toHaveBeenCalledTimes(1);
    expect(spies.aiSummary.mock.calls[0]?.[0].url.search).toBe('');

    await user.click(await element('sbom-scan-tab', 'sbom'));
    await element('sbom-scan-sbom');
    await user.click(await element('sbom-scan-tab', 'aibom'));

    await waitFor(() => expect(spies.aiSummary).toHaveBeenCalledTimes(2));
  });
});
