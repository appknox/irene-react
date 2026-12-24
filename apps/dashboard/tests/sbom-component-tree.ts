import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createElement } from 'react';
import { vi } from 'vitest';

import { SbomEndpoints, SbomService, type ApiSbomComponent } from '@irene/api/services/sbom';

import { componentPurl } from '@/features/sbom/utils/purl';
import { buildApiSbomComponent, buildApiSbomFile } from '@tests/factories';
import { renderWithProviders } from '@tests/render';
import { mockSbomModule, type SbomFixture } from '@tests/sbom';
import { element } from '@tests/sbom-scan-details';
import { SbomTreeHost, type SbomTreeHostProps } from '@tests/sbom-tree-host';
import { buildAPITestURL, server } from '@tests/server';

/** The label the tree gives a component. */
export const purlOf = ({ bom_ref, name, version }: ApiSbomComponent) =>
  componentPurl({ bomRef: bom_ref, name, version });

/** `count` components, none with dependencies of its own unless overridden. */
export const buildComponents = (count: number, overrides: Partial<ApiSbomComponent> = {}) =>
  Array.from({ length: count }, () => buildApiSbomComponent({ dependency_count: 0, ...overrides }));

/** A component that depends on others. */
export const buildParent = (overrides: Partial<ApiSbomComponent> = {}) =>
  buildApiSbomComponent({ dependency_count: 1, ...overrides });

/**
 * Answers each component's dependencies with its own, a page at a time.
 *
 * @param byParent - The dependencies of each component, by its id.
 * @param gate - Held before every answer, to look at the tree while it waits.
 * @param pageSize - The most the server puts in a page, for a "View More" without drawing a full page.
 * @returns A spy called with the component asked about and the page.
 */
export function mockDependencies(
  byParent: Map<ApiSbomComponent['id'], ApiSbomComponent[]>,
  gate: Promise<unknown> = Promise.resolve(),
  pageSize = Infinity
) {
  const spy = vi.fn<(componentId: string, params: Record<string, string>) => void>();

  server.use(
    http.get(buildAPITestURL(SbomEndpoints.componentDependencies('*')), async ({ request }) => {
      const url = new URL(request.url);
      const componentId = url.pathname.split('/').at(-2) ?? '';
      const offset = Number(url.searchParams.get('offset'));
      const limit = Number(url.searchParams.get('limit'));
      const all = [...byParent].find(([id]) => String(id) === componentId)?.[1] ?? [];

      spy(componentId, Object.fromEntries(url.searchParams));
      await gate;

      return HttpResponse.json({
        count: all.length,
        next: null,
        previous: null,
        results: all.slice(offset, offset + Math.min(limit, pageSize)),
      });
    })
  );

  return spy;
}

/** A promise the test settles when it has seen what waiting looks like. */
export function buildGate() {
  let open: () => void = () => undefined;

  const gate = new Promise<void>((resolve) => {
    open = resolve;
  });

  return { gate, open };
}

/** The rows of the tree that stand for components, in the order drawn. */
export const nodeRows = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-test-sbom-tree-node]'));

/** The labels drawn, in order. */
export const labels = () =>
  Array.from(document.querySelectorAll('[data-test-sbom-tree-label]'), (node) => node.textContent);

/** The row of the node whose key is the chain of ids given. */
export const nodeRow = (...ids: ApiSbomComponent['id'][]) =>
  element('sbom-tree-node', ids.join(':'));

/** A named control inside a row. */
export function control(row: HTMLElement, name: string) {
  const found = row.querySelector<HTMLElement>(`[data-test-${name}]`);

  if (!found) {
    throw new Error(`The row has no data-test-${name}`);
  }

  return found;
}

/**
 * Renders the tree without the app around it, for the tests whose subject is the
 * tree and not the route.
 *
 * @param roots - The scan's root components.
 * @param props - The tree's optional props.
 * @param fixture - What else the SBOM endpoints answer with.
 */
export async function renderTree(
  roots: ApiSbomComponent[],
  props: Omit<SbomTreeHostProps, 'file' | 'navigation'> = {},
  fixture: Partial<SbomFixture> = {}
) {
  const apiFile = buildApiSbomFile();
  const spies = mockSbomModule({ components: roots, file: apiFile, ...fixture });
  const file = await SbomService.getFile(apiFile.id);
  const navigation = { hrefOf: vi.fn(() => ''), open: vi.fn() };

  const render = () =>
    renderWithProviders(createElement(SbomTreeHost, { ...props, file, navigation }));

  return { file, spies, navigation, render, user: userEvent.setup() };
}
