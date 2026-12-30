import { faker } from '@faker-js/faker';
import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  choose,
  element,
  lastRequest,
  mockScan,
  openScan,
  query,
  searchesOf,
  setUpScanDetailsSession,
} from '@tests/sbom-scan-details';

import { buildApiSbomAiComponent } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { aiRows, buildAiScan, cellsOf, openAiBom } from '@tests/sbom-ai-bom';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

describe('AI-BOM component table', () => {
  it('shows name, type and purpose, with purpose falling back to the model category, then the class text', async () => {
    const purposed = buildApiSbomAiComponent({ ai_artifact_class: 'library' });
    const categorised = buildApiSbomAiComponent({ ai_purpose: '', ai_artifact_class: 'tokenizer' });

    const classed = buildApiSbomAiComponent({
      ai_purpose: '',
      ai_model_category: '',
      ai_artifact_class: 'cloud_endpoint',
    });

    const unknown = buildApiSbomAiComponent({
      ai_purpose: '',
      ai_model_category: '',
      ai_artifact_class: null,
    });

    await openAiBom(buildAiScan([purposed, categorised, classed, unknown]));
    await waitFor(() => expect(aiRows()).toHaveLength(4));

    expect([...aiRows()].map(cellsOf)).toEqual([
      [purposed.name, akMT('sbomModule.aiTypeLabel.library'), purposed.ai_purpose],
      [categorised.name, akMT('sbomModule.supportingArtifact'), categorised.ai_model_category],
      [
        classed.name,
        akMT('sbomModule.aiTypeLabel.cloudEndpoint'),
        akMT('sbomModule.aiPurposeFallback.cloudEndpoint'),
      ],
      [unknown.name, '-', ''],
    ]);

    const [name, , purpose] = [...aiRows()[0].querySelectorAll('td > *')];

    expect(name).toHaveAttribute('title', purposed.name);
    expect(name).toHaveClass('truncate');
    expect(purpose).toHaveAttribute('title', purposed.ai_purpose);
    expect(purpose).toHaveClass('truncate');
  });

  it('asks for AI components only, without the reachability filter, when insights is the scan view', async () => {
    const scan = buildAiScan([buildApiSbomAiComponent()]);
    scan.file.reachability_status = 3;

    const { user, spies } = await openScan(
      scan,
      '?view_type=list&component_query=abc&component_type=2&is_dependency=true'
    );

    await user.click(await element('sbom-scan-tab', 'aibom'));
    await waitFor(() => expect(aiRows()).toHaveLength(1));

    expect(lastRequest(spies)).toEqual({ limit: '25', offset: '0', is_ai_component: 'true' });
    expect(await element('sbom-scan-search')).toHaveValue('');
  });

  it('offers the AI types in order, in a panel wider than the other filters', async () => {
    const { user } = await openAiBom(buildAiScan([buildApiSbomAiComponent()]));

    await user.click(await element('sbom-column-filter', 'ai-type'));

    const panel = await element('ak-filter-dropdown-panel', 'ai-type');
    const options = [...panel.querySelectorAll('[data-test-ak-filter-dropdown-option]')];

    expect(options.map((option) => option.textContent)).toEqual([
      akMT('all'),
      akMT('sbomModule.aiTypeLabel.model'),
      akMT('sbomModule.aiTypeLabel.library'),
      akMT('sbomModule.aiTypeLabel.cloudEndpoint'),
      akMT('sbomModule.aiTypeLabel.platformManagedAi'),
      akMT('sbomModule.aiTypeLabel.runtimeModelReference'),
      akMT('sbomModule.supportingArtifact'),
    ]);

    expect(panel).toHaveClass('w-49', 'min-w-49');
  });

  it('filters by an AI type from the first page', async () => {
    const { user, spies } = await openAiBom(buildAiScan([buildApiSbomAiComponent()]), {
      search: '&component_offset=25',
    });

    await choose(user, 'ai-type', 'supporting_artifact');

    await waitFor(() =>
      expect(lastRequest(spies)).toMatchObject({
        ai_artifact_class: 'supporting_artifact',
        offset: '0',
      })
    );
  });

  it('clears the AI type filter, back to the first page', async () => {
    const { user, router } = await openAiBom(buildAiScan([buildApiSbomAiComponent()]), {
      search: '&ai_artifact_class=model&component_offset=25',
    });

    await user.click(await element('sbom-column-filter', 'ai-type'));
    await user.click(await element('sbom-column-filter-clear', 'ai-type'));

    await waitFor(() =>
      expect(router.state.location.search).not.toHaveProperty('ai_artifact_class')
    );

    expect(router.state.location.search).toMatchObject({ component_offset: 0 });
  });

  it('searches once the typing stops, from the first page', async () => {
    const { user, spies, router } = await openAiBom(buildAiScan(), {
      search: '&component_offset=25',
    });

    const box = await element('sbom-scan-search');

    expect(box).toHaveAttribute('placeholder', akMT('search'));
    expect(box).toHaveAccessibleName(akMT('search'));

    await user.type(box, 'abc');

    await waitFor(() => expect(lastRequest(spies)).toMatchObject({ q: 'abc', offset: '0' }));
    expect(searchesOf(spies)).toEqual(['abc']);
    expect(router.state.location.search).toMatchObject({ component_query: 'abc' });
  });

  it('opens on the page, search and type the address holds', async () => {
    const components = Array.from({ length: 30 }, () => buildApiSbomAiComponent());

    const { spies } = await openAiBom(buildAiScan(components), {
      search: '&component_limit=10&component_offset=20&component_query=abc&ai_artifact_class=model',
    });

    await waitFor(() => expect(aiRows()).toHaveLength(10));

    expect(lastRequest(spies)).toEqual({
      limit: '10',
      offset: '20',
      q: 'abc',
      ai_artifact_class: 'model',
      is_ai_component: 'true',
    });

    expect(await element('sbom-scan-search')).toHaveValue('abc');
  });

  it('writes the page to the address', async () => {
    const components = Array.from({ length: 30 }, () => buildApiSbomAiComponent());

    const { user, router } = await openAiBom(buildAiScan(components), {
      search: '&component_limit=10',
    });

    await user.click(await screen.findByRole('button', { name: /next/i }));

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ component_offset: 10 })
    );
  });

  it('returns to the first page when the page size changes', async () => {
    const components = Array.from({ length: 30 }, () => buildApiSbomAiComponent());

    const { user, router } = await openAiBom(buildAiScan(components), {
      search: '&component_limit=10&component_offset=10',
    });

    await user.click(await screen.findByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '50' }));

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({
        component_limit: 50,
        component_offset: 0,
      })
    );
  });

  it('says the request was refused and lists nothing', async () => {
    const notify = vi.spyOn(akNotify, 'error');
    const scan = buildAiScan([buildApiSbomAiComponent()]);
    mockScan(scan);

    server.use(
      http.get(
        buildAPITestURL(SbomEndpoints.fileComponents('*')),
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.NOT_FOUND })
      )
    );

    await renderAtRoute(`${scan.path}?is_ai_component=true`);

    await waitFor(() =>
      expect(notify).toHaveBeenCalledWith(akMT('sbomModule.componentsLoadFailed'))
    );

    expect(await element('sbom-list-state-empty-title')).toHaveTextContent(
      akMT('errorCouldNotLoadData')
    );

    expect(query('sbom-ai-bom-table')).toBeNull();
  });

  it('says a search could not be loaded when it is refused, not that nothing matches', async () => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');

    const { user } = await openAiBom(buildAiScan());

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.fileComponents('*')), ({ request }) =>
        new URL(request.url).searchParams.has('q')
          ? new HttpResponse(null, { status: HTTP_STATUS_CODES.FORBIDDEN })
          : undefined
      )
    );

    await user.type(await element('sbom-scan-search'), faker.string.alpha(3));

    expect(await element('sbom-list-refused')).toHaveTextContent(akMT('errorCouldNotLoadData'));
    expect(query('sbom-ai-bom-no-matches')).toBeNull();
    expect(query('sbom-ai-bom-table')).toBeInTheDocument();
  });
});
