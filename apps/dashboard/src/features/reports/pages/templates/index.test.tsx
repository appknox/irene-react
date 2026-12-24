import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { buildSession } from '@tests/factories';
import { mockLuna } from '@tests/luna';
import { renderAtRoute } from '@tests/render';
import { mockReporting } from '@tests/reports';

import { REPORT_TEMPLATES } from './templates';

const TEMPLATES = '/dashboard/reports/templates';

const searchBox = () =>
  screen.findByRole('searchbox', { name: akMT('reportModule.templates.search') });

/** The template names in the table, top to bottom. */
const listedNames = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent);

const shownCount = (shown: number) =>
  akMT('reportModule.templates.showing', { shown, total: REPORT_TEMPLATES.length });

/* Each test renders the whole page through the router, which CI runs a few times slower than a laptop. */
const PAGE_TEST = { timeout: 15_000 };

describe('TemplatesPage', PAGE_TEST, () => {
  beforeEach(() => {
    mockLuna({ now: () => 0 });
    storeSession(buildSession());
    mockReporting();
  });

  it('lists every template with its count and a way back to generating', async () => {
    await renderAtRoute(TEMPLATES);

    expect(
      await screen.findByRole('heading', { name: akMT('reportModule.templates.title'), level: 1 })
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText(
        akMT('reportModule.templates.count', { count: REPORT_TEMPLATES.length })
      )
    ).toHaveTextContent(String(REPORT_TEMPLATES.length));

    expect(listedNames()).toEqual(REPORT_TEMPLATES.map((template) => akMT(template.name)));
    expect(screen.getByText(shownCount(REPORT_TEMPLATES.length))).toBeInTheDocument();

    expect(
      screen.getByRole('link', { name: akMT('reportModule.aiGenerateEngine') })
    ).toHaveAttribute('href', '/dashboard/reports/generate');
  });

  it('narrows the list to the templates holding every word searched, and Escape clears it', async () => {
    const [template] = REPORT_TEMPLATES;
    const name = template ? akMT(template.name) : '';

    await renderAtRoute(TEMPLATES);
    await userEvent.type(await searchBox(), `  ${name.toUpperCase()} `);

    const listed = listedNames();

    expect(listed).toContain(name);
    expect(listed.length).toBeLessThan(REPORT_TEMPLATES.length);
    expect(screen.getByText(shownCount(listed.length))).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    expect(await searchBox()).toHaveValue('');
    expect(listedNames()).toHaveLength(REPORT_TEMPLATES.length);
  });

  it('keeps the words searched in the address, so the narrowed list opens again from it', async () => {
    const [template] = REPORT_TEMPLATES;
    const name = template ? akMT(template.name) : '';

    const { router } = await renderAtRoute(TEMPLATES);

    await userEvent.type(await searchBox(), name);

    await waitFor(() => expect(router.state.location.search).toEqual({ search: name }));

    cleanup();
    await renderAtRoute(`${TEMPLATES}?search=${encodeURIComponent(name)}`);

    expect(await searchBox()).toHaveValue(name);
    expect(listedNames()).toContain(name);
    expect(listedNames().length).toBeLessThan(REPORT_TEMPLATES.length);
  });

  it('keeps the search when a key other than Escape is pressed', async () => {
    await renderAtRoute(TEMPLATES);
    await userEvent.type(await searchBox(), 'scan{ArrowLeft}');

    expect(await searchBox()).toHaveValue('scan');
  });

  it('says nothing matched, and Clear search brings every template back', async () => {
    await renderAtRoute(TEMPLATES);
    await userEvent.type(await searchBox(), 'zzqx nothing matches this');

    expect(screen.getByText(akMT('reportModule.templates.noMatch'))).toBeInTheDocument();
    expect(screen.getByText(akMT('reportModule.templates.noMatchHint'))).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByText(shownCount(0))).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.templates.clearSearch') })
    );

    expect(listedNames()).toHaveLength(REPORT_TEMPLATES.length);
    expect(await searchBox()).toHaveValue('');
  });

  it("opens a new chat asking the template's question from Generate report", async () => {
    const template = REPORT_TEMPLATES.find((each) => each.kind === 'chart') ?? REPORT_TEMPLATES[0];
    const name = template ? akMT(template.name) : '';

    const { router } = await renderAtRoute(TEMPLATES);

    await userEvent.click(
      await screen.findByRole('button', {
        name: akMT('reportModule.templates.generateFor', { name }),
      })
    );

    expect(await screen.findByText(template?.prompt ?? '')).toBeInTheDocument();
    expect(router.state.location.pathname).toMatch(/^\/dashboard\/reports\/generate\//);
  });
});
