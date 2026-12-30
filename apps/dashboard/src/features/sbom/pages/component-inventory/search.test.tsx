import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SbomEndpoints, type ApiSbomInventoryComponent } from '@irene/api/services/sbom';
import { akMT } from '@irene/translations/intl';

import { buildApiSbomInventoryComponent } from '@tests/factories';
import { INVENTORY, inventoryPath, openInventory } from '@tests/sbom-component-inventory';
import { buildGate } from '@tests/sbom-component-tree';
import { element, query, rows, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

const PLACEHOLDER = () => akMT('sbomModule.componentInventory.searchPlaceholder');

afterEach(() => vi.useRealTimers());

type Spies = Awaited<ReturnType<typeof openInventory>>['spies'];

/** The query of the newest inventory request. */
const lastSearch = (spies: Spies) =>
  Object.fromEntries(spies.inventory.mock.calls.at(-1)?.[0].params ?? []);

/** The search box of an open page, read at once: waiting for it would hang while the timers are held. */
const box = () => screen.getByRole('textbox', { name: PLACEHOLDER() });

const type = (text: string) => fireEvent.change(box(), { target: { value: text } });

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

/** Answers each search with its own rows once its gate, if it has one, is open; lists what was asked. */
function answerSearches(
  answers: Record<string, { items: ApiSbomInventoryComponent[]; gate?: Promise<void> }>
) {
  const asked: string[] = [];

  server.use(
    http.get(buildAPITestURL(SbomEndpoints.inventory()), async ({ request }) => {
      const text = new URL(request.url).searchParams.get('q') ?? '';
      const answer = answers[text];

      asked.push(text);
      await answer?.gate;

      const results = answer?.items ?? [];

      return HttpResponse.json({ count: results.length, next: null, previous: null, results });
    })
  );

  return asked;
}

describe('SBOM component inventory search', () => {
  it('shows the title, the description and the prompt, and asks for nothing, before a search', async () => {
    const { spies } = await openInventory();

    expect(query('sbom-inventory-title')).toHaveTextContent(
      akMT('sbomModule.componentInventory.title')
    );

    expect(query('sbom-inventory-description')).toHaveTextContent(
      akMT('sbomModule.componentInventory.description')
    );

    expect(query('sbom-inventory-prompt')).toHaveTextContent(
      akMT('sbomModule.componentInventory.searchPromptTitle')
    );

    expect(query('sbom-inventory-prompt')).toHaveTextContent(
      akMT('sbomModule.componentInventory.searchPromptDescription')
    );

    expect(query('sbom-inventory-prompt-svg')).toBeInTheDocument();
    expect(query('sbom-inventory-search-hint')).toBeNull();
    expect(query('sbom-inventory-search-clear')).toBeNull();
    expect(query('sbom-inventory-table')).toBeNull();
    expect(spies.inventory).not.toHaveBeenCalled();
  });

  it.each(['ju', ' ju ', 'j'])('hints and asks for nothing when "%s" is searched', async (text) => {
    const { spies } = await openInventory(inventoryPath(text));

    const hint = await element('sbom-inventory-search-hint');

    expect(hint).toHaveTextContent(akMT('sbomModule.componentInventory.minSearchLengthHint'));
    expect(box()).toHaveAccessibleDescription(hint.textContent ?? '');
    expect(query('sbom-inventory-prompt')).toBeInTheDocument();
    expect(spies.inventory).not.toHaveBeenCalled();
  });

  it('gives no hint for spaces alone', async () => {
    const { spies } = await openInventory(inventoryPath('    '));

    expect(box()).toHaveValue('    ');
    expect(query('sbom-inventory-search-hint')).toBeNull();
    expect(query('sbom-inventory-prompt')).toBeInTheDocument();
    expect(spies.inventory).not.toHaveBeenCalled();
  });

  it('writes the search to the address after 500 ms of quiet, from the first page', async () => {
    const component = buildApiSbomInventoryComponent();

    const { spies, router } = await openInventory(
      `${INVENTORY}?component_offset=50&component_limit=25`,
      { inventory: [component] }
    );

    vi.useFakeTimers();
    type('jun');
    await advance(499);
    type(component.component_name);

    expect(box()).toHaveValue(component.component_name);

    await advance(499);
    expect(router.state.location.search).not.toHaveProperty('component_query');
    expect(spies.inventory).not.toHaveBeenCalled();

    await advance(1);
    /* The timers are let go once the answer is in, since it was asked for under them. */
    await act(() => vi.waitFor(() => expect(rows()).toHaveLength(1)));
    vi.useRealTimers();

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        component_limit: 25,
        component_offset: 0,
        component_query: component.component_name,
      })
    );

    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(spies.inventory).toHaveBeenCalledTimes(1);

    expect(lastSearch(spies)).toEqual({
      limit: '25',
      offset: '0',
      q: component.component_name,
    });
  });

  it('writes a short search to the address too, and shows the prompt at once', async () => {
    const component = buildApiSbomInventoryComponent();

    const { spies, router } = await openInventory(inventoryPath(component.component_name), {
      inventory: [component],
    });

    await waitFor(() => expect(rows()).toHaveLength(1));
    type('ju');

    expect(query('sbom-inventory-prompt')).toBeInTheDocument();
    expect(query('sbom-inventory-table')).toBeNull();

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ component_query: 'ju' })
    );

    expect(spies.inventory).toHaveBeenCalledTimes(1);
  });

  it('empties the box and the address at once with "Clear"', async () => {
    const component = buildApiSbomInventoryComponent();

    const { user, router } = await openInventory(
      inventoryPath(component.component_name, { component_type: 'library' }),
      { inventory: [component] }
    );

    const clear = await element('sbom-inventory-search-clear');

    expect(clear).toHaveTextContent(akMT('clear'));
    await user.click(clear);

    expect(box()).toHaveValue('');
    expect(box()).toHaveFocus();
    expect(query('sbom-inventory-prompt')).toBeInTheDocument();
    expect(query('sbom-inventory-search-clear')).toBeNull();

    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        component_limit: 50,
        component_offset: 0,
        component_type: 'library',
      })
    );
  });

  it('searches again when the address changes the query by itself, and never writes the old one back', async () => {
    const [first, second] = [buildApiSbomInventoryComponent(), buildApiSbomInventoryComponent()];

    const { spies, router } = await openInventory(inventoryPath(first.component_name), {
      inventory: [first],
    });

    await waitFor(() => expect(rows()).toHaveLength(1));

    vi.useFakeTimers();
    type(`${first.component_name}-typed`);
    await advance(300);

    await act(async () => {
      await router.navigate({ to: INVENTORY, search: { component_query: second.component_name } });
    });

    expect(box()).toHaveValue(second.component_name);

    await advance(1000);
    vi.useRealTimers();

    expect(box()).toHaveValue(second.component_name);
    expect(router.state.location.search).toEqual({ component_query: second.component_name });

    expect(spies.inventory.mock.calls.map(([{ params }]) => params.get('q'))).toEqual([
      first.component_name,
      second.component_name,
    ]);

    expect(lastSearch(spies).offset).toBe('0');
  });

  it('keeps what is typed while the address is still taking the text before it', async () => {
    const { router } = await openInventory();
    const { gate, open } = buildGate();
    const navigate = router.navigate.bind(router);

    vi.spyOn(router, 'navigate').mockImplementationOnce(async (options) => {
      await gate;
      await navigate(options);
    });

    type('junit');
    await waitFor(() => expect(router.navigate).toHaveBeenCalledTimes(1));

    type('junit-api');

    await act(async () => {
      open();
      await gate;
    });

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ component_query: 'junit' })
    );

    expect(box()).toHaveValue('junit-api');

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ component_query: 'junit-api' })
    );
  });
});

describe('SBOM component inventory between a search and its answer', () => {
  it('shows it is loading from the third character on, not that nothing was found', async () => {
    const component = buildApiSbomInventoryComponent();
    const { gate, open } = buildGate();

    await openInventory();
    const asked = answerSearches({ [component.component_name]: { items: [component], gate } });

    type(component.component_name);

    expect(query('sbom-list-state')).toHaveAttribute('aria-busy', 'true');
    expect(query('sbom-list-state')).toHaveTextContent(akMT('loading'));

    await waitFor(() => expect(asked).toEqual([component.component_name]));
    expect(query('sbom-list-state')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText(akMT('sbomModule.componentInventory.noResultsTitle'))).toBeNull();

    open();
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(query('sbom-list-state')).toBeNull();
  });

  it('answers a search typed while another is running, and never shows the older answer', async () => {
    const [older, newer] = [buildApiSbomInventoryComponent(), buildApiSbomInventoryComponent()];
    const [olderAnswer, newerAnswer] = [buildGate(), buildGate()];

    await openInventory();

    const asked = answerSearches({
      [older.component_name]: { items: [older], gate: olderAnswer.gate },
      [newer.component_name]: { items: [newer], gate: newerAnswer.gate },
    });

    type(older.component_name);
    await waitFor(() => expect(asked).toEqual([older.component_name]));

    type(newer.component_name);
    olderAnswer.open();
    await waitFor(() => expect(asked).toEqual([older.component_name, newer.component_name]));

    expect(screen.queryByText(older.component_name)).toBeNull();
    expect(query('sbom-list-state')).toHaveAttribute('aria-busy', 'true');

    newerAnswer.open();
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(rows()[0]).toHaveTextContent(newer.component_name);
  });

  it('hides the rows of the last search while the next is typed', async () => {
    const [first, second] = [buildApiSbomInventoryComponent(), buildApiSbomInventoryComponent()];

    await openInventory(inventoryPath(first.component_name), { inventory: [first] });
    await waitFor(() => expect(rows()).toHaveLength(1));
    answerSearches({ [second.component_name]: { items: [second] } });

    type(second.component_name);

    expect(rows()).toHaveLength(0);
    expect(query('sbom-list-state')).toHaveAttribute('aria-busy', 'true');

    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(rows()[0]).toHaveTextContent(second.component_name);
  });
});
