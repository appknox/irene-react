import { configure, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Fragment, Suspense, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { buildCryptoAsset } from '@tests/factories';
import { renderWithProviders } from '@tests/render';
import { mockCryptoAsset, mockCryptoAssets, mockCryptoAssetSummary } from '@tests/sbom';

import { findEmbeddablePage, findPageSkeleton } from './index';
import { SbomCbom } from './sbom-cbom';
import { SbomCryptoAsset } from './sbom-crypto-asset';

/* The list comes after two answers, one after the other, which can pass the usual second. */
configure({ asyncUtilTimeout: 4000 });

/** What the host hands in for the CBOM tab, as its own address has it. */
const cbomProps = (overrides: Record<string, unknown> = {}) => ({
  sbFileId: '42',
  request: {},
  onRequestChange: vi.fn(),
  assetAddress: (assetId: number) => `/crypto-assets/${assetId}`,
  ...overrides,
});

const cryptoAssetProps = (overrides: Record<string, unknown> = {}) => ({
  sbFileId: '42',
  assetId: '7',
  packageName: 'com.example.demohealth',
  listAddress: '/scans/42?bom=cbom',
  tab: null,
  onTabChange: vi.fn(),
  ...overrides,
});

describe('the pages a host may render', () => {
  it('renders the CBOM of the file the host names', async () => {
    const asset = buildCryptoAsset();
    const Page = findEmbeddablePage('SbomCbom');

    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);

    if (!Page) {
      throw new Error('SbomCbom is not registered');
    }

    renderWithProviders(
      <Suspense fallback={null}>
        <Page {...cbomProps()} />
      </Suspense>
    );

    expect(await screen.findByText(asset.name)).toBeInTheDocument();
  });

  it('finds nothing under a name no page has', () => {
    expect(findEmbeddablePage('NoSuchPage')).toBeUndefined();
  });

  it('leaves the wait for the CBOM to the host, which draws it from the first paint', () => {
    expect(findPageSkeleton('SbomCbom')).toBeUndefined();
    expect(findPageSkeleton('SbomCryptoAsset')).toBeUndefined();
  });

  it('renders the asset the host names', async () => {
    const asset = mockCryptoAsset({ id: 7 });
    const Page = findEmbeddablePage('SbomCryptoAsset');

    if (!Page) {
      throw new Error('SbomCryptoAsset is not registered');
    }

    renderWithProviders(
      <Suspense fallback={null}>
        <Page {...cryptoAssetProps()} />
      </Suspense>
    );

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(asset.name);
  });
});

describe('what the host hands in for the CBOM', () => {
  it.each([{ sbFileId: '' }, { sbFileId: undefined }, { assetAddress: undefined }])(
    'refuses to render without what it cannot do without: %o',
    (props) => {
      expect(() => renderWithProviders(<SbomCbom {...cbomProps(props)} />)).toThrow();
    }
  );

  it.each([
    [
      'reads the filters and the page',
      {
        q: 'aes',
        asset_type: 'key_material',
        source: 'open_source',
        strength: 'weak',
        limit: '10',
        offset: '20',
      },
      {
        q: 'aes',
        asset_type: 'key_material',
        source: 'open_source',
        strength: 'weak',
        limit: '10',
        offset: '20',
      },
    ],
    [
      'opens on the first page of everything where the address names none',
      { q: null, asset_type: null, source: null, strength: null, limit: null, offset: null },
      { limit: '25', offset: '0' },
    ],
    [
      'leaves out what an address written by hand gets wrong',
      { q: '', asset_type: 'x', source: 'x', strength: 'x', limit: '9999', offset: '-3' },
      { limit: '25', offset: '0' },
    ],
    [
      'starts at the beginning of a page, wherever in it the address points',
      { limit: '10', offset: '27' },
      { limit: '10', offset: '20' },
    ],
  ])('%s', async (_what, request, asked) => {
    mockCryptoAssetSummary();

    const requests = mockCryptoAssets([]);

    renderWithProviders(<SbomCbom {...cbomProps({ request })} />);

    await waitFor(() => expect(requests).toHaveLength(1));

    expect(Object.fromEntries(requests[0])).toEqual(asked);
  });

  it('starts afresh on another file', async () => {
    const asset = buildCryptoAsset();

    mockCryptoAssetSummary();

    const requests = mockCryptoAssets([asset]);

    /* The host hands the next file in to the screen it already has up. */
    function Host() {
      const [props, setProps] = useState(cbomProps({ request: { q: asset.name } }));

      return (
        <Fragment>
          <SbomCbom {...props} />

          <button onClick={() => setProps(cbomProps({ sbFileId: '43' }))}>next file</button>
        </Fragment>
      );
    }

    renderWithProviders(<Host />);
    await screen.findByText(asset.name);
    await userEvent.click(screen.getByRole('button', { name: 'next file' }));

    await waitFor(() => expect(requests.at(-1)?.get('q')).toBeNull());
  });
});

describe('what the host hands in for one asset', () => {
  it.each([{ sbFileId: '' }, { assetId: undefined }, { listAddress: '' }, { onTabChange: null }])(
    'refuses to render without what it cannot do without: %o',
    (props) => {
      expect(() => renderWithProviders(<SbomCryptoAsset {...cryptoAssetProps(props)} />)).toThrow();
    }
  );

  it.each([
    [null, akMT('sbomModule.cbom.details.overview')],
    ['nonsense', akMT('sbomModule.cbom.details.overview')],
    ['quantum', akMT('sbomModule.cbom.column.quantum')],
  ])('opens the tab %s of the address, on %s', async (tab, name) => {
    mockCryptoAsset({ id: 7 });
    renderWithProviders(<SbomCryptoAsset {...cryptoAssetProps({ tab })} />);

    expect(await screen.findByRole('tab', { name, selected: true })).toBeInTheDocument();
  });

  it('names the app by what the host has for it, even nothing', async () => {
    mockCryptoAsset({ id: 7 });
    renderWithProviders(<SbomCryptoAsset {...cryptoAssetProps({ packageName: undefined })} />);

    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('asks the host to put the open tab in the address', async () => {
    const onTabChange = vi.fn();

    mockCryptoAsset({ id: 7 });
    renderWithProviders(<SbomCryptoAsset {...cryptoAssetProps({ onTabChange })} />);

    await userEvent.click(
      await screen.findByRole('tab', { name: akMT('sbomModule.cbom.column.quantum') })
    );

    expect(onTabChange).toHaveBeenLastCalledWith('quantum');
  });
});
