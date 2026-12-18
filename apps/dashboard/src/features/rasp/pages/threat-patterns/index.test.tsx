import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { formatRaspCount } from '@/features/rasp';
import { buildSession } from '@tests/factories';
import { buildRaspPatternRow, buildRaspPatternsPage } from '@tests/factories/rasp-threats';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { mockRaspThreatsSection, RASP_THREATS_URLS } from '@tests/rasp/threats';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const PATTERNS = '/dashboard/rasp/threats/patterns';

const tile = (label: string) =>
  screen.getByText(label).closest<HTMLElement>('[data-test-rasp-stat-tile]');

/** Opens the Patterns tab and waits for its header. */
const openPatterns = async () => {
  const rendered = await renderAtRoute(PATTERNS);

  await screen.findByRole('heading', { level: 1, name: akMT('rasp.threats.title') });

  return rendered;
};

describe('RaspThreatPatternsPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
  });

  it('sits under the Threats header, on the Patterns tab', async () => {
    mockRaspThreatsSection();

    await openPatterns();

    expect(screen.getByText(akMT('rasp.threats.subtitle'))).toBeInTheDocument();

    expect(screen.getByRole('tab', { name: akMT('rasp.threats.tabs.patterns') })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    expect(screen.getByRole('tab', { name: akMT('rasp.threats.tabs.events') })).toHaveAttribute(
      'aria-selected',
      'false'
    );
  });

  it('states how the server labelled the patterns, and that they are never detections', async () => {
    const { patterns } = mockRaspThreatsSection();

    await openPatterns();

    expect(
      await screen.findByText(
        akMT('rasp.threats.patterns.honesty', { labelling: patterns.labelling })
      )
    ).toBeInTheDocument();
  });

  it('counts the clusters and the events they hold', async () => {
    const one = buildRaspPatternRow();
    const two = buildRaspPatternRow();

    mockRaspThreatsSection({ patterns: buildRaspPatternsPage({ patterns: [one, two] }) });

    await openPatterns();

    await waitFor(() =>
      expect(tile(akMT('rasp.threats.patterns.clusters'))).toHaveTextContent(formatRaspCount(2))
    );

    expect(tile(akMT('rasp.threats.patterns.eventsInClusters'))).toHaveTextContent(
      formatRaspCount(one.count + two.count)
    );
  });

  it('lists each pattern with its signature, and drills onto the events of its threat and app', async () => {
    const signed = buildRaspPatternRow({
      drillFilter: { threatId: 'frida', appId: 'com.example.wallet', toolSignature: 'dexdump' },
    });

    const unsigned = buildRaspPatternRow({
      drillFilter: { threatId: 'emulator', appId: 'com.example.fleet', toolSignature: null },
    });

    mockRaspThreatsSection({ patterns: buildRaspPatternsPage({ patterns: [signed, unsigned] }) });

    await openPatterns();

    const table = await screen.findByRole('table');
    const [first, second] = within(table).getAllByRole('row').slice(1);

    expect(first).toHaveTextContent(signed.title);

    expect(first).toHaveTextContent(
      akMT('rasp.threats.patterns.toolSignature', { signature: 'dexdump' })
    );

    expect(first).toHaveTextContent(formatRaspCount(signed.count));
    expect(first).toHaveTextContent(formatRaspCount(signed.deviceCount));
    expect(second).toHaveTextContent(akMT('rasp.threats.patterns.noToolSignature'));

    expect(
      within(first).getByRole('link', { name: akMT('rasp.threats.patterns.drill') })
    ).toHaveAttribute('href', '/dashboard/rasp/threats?threat=frida&app=com.example.wallet');
  });

  it('lands the drill on the events filtered by the pattern', async () => {
    const pattern = buildRaspPatternRow();

    mockRaspThreatsSection({ patterns: buildRaspPatternsPage({ patterns: [pattern] }) });

    const { router } = await openPatterns();

    await userEvent.click(
      await screen.findByRole('link', { name: akMT('rasp.threats.patterns.drill') })
    );

    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/rasp/threats'));

    expect(router.state.location.search).toEqual({
      threat: pattern.drillFilter.threatId,
      app: pattern.drillFilter.appId,
    });
  });

  it('reads the patterns of the window chosen', async () => {
    const windows: (string | null)[] = [];

    mockRaspThreatsSection();

    server.use(
      http.get(RASP_THREATS_URLS.patterns, ({ request }) => {
        windows.push(new URL(request.url).searchParams.get('window'));

        return HttpResponse.json(buildRaspPatternsPage());
      })
    );

    await openPatterns();

    await waitFor(() => expect(windows).toEqual(['24']));

    await userEvent.click(
      screen.getByRole('combobox', { name: akMT('rasp.threats.patterns.windowLabel') })
    );

    await userEvent.click(
      await screen.findByRole('option', { name: akMT('rasp.threats.patterns.window.h72') })
    );

    await waitFor(() => expect(windows).toEqual(['24', '72']));
  });

  it('names the threshold when no pattern formed in the window', async () => {
    const { patterns } = mockRaspThreatsSection({
      patterns: buildRaspPatternsPage({ patterns: [] }),
    });

    await openPatterns();

    expect(
      await screen.findByText(
        akMT('rasp.threats.patterns.emptyHint', { threshold: patterns.threshold })
      )
    ).toBeInTheDocument();

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('quotes the refusal when the patterns are refused', async () => {
    mockRaspThreatsSection();

    server.use(
      http.get(RASP_THREATS_URLS.patterns, () =>
        raspRefusal(403, 'missing_scope', 'events:read is required.')
      )
    );

    await openPatterns();

    expect(
      await screen.findByText('403 missing_scope events:read is required.')
    ).toBeInTheDocument();

    expect(tile(akMT('rasp.threats.patterns.clusters'))).toHaveTextContent(
      akMT('rasp.common.none')
    );
  });
});
