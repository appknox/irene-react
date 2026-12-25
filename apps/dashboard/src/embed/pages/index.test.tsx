import { screen } from '@testing-library/react';
import { Suspense } from 'react';
import { describe, expect, it } from 'vitest';

import { buildCryptoAsset } from '@tests/factories';
import { renderWithProviders } from '@tests/render';
import { mockCryptoAssets, mockCryptoAssetSummary } from '@tests/sbom';

import { findEmbeddablePage, findPageSkeleton } from './index';
import { SbomCbom } from './sbom-cbom';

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
        <Page sbFileId="42" />
      </Suspense>
    );

    expect(await screen.findByText(asset.name)).toBeInTheDocument();
  });

  it('finds nothing under a name no page has', () => {
    expect(findEmbeddablePage('NoSuchPage')).toBeUndefined();
  });

  it('leaves the wait for the CBOM to the host, which draws it from the first paint', () => {
    expect(findPageSkeleton('SbomCbom')).toBeUndefined();
  });

  it.each([{}, { sbFileId: '' }, { sbFileId: undefined }])(
    'refuses to render the CBOM of no file: %o',
    (props) => {
      expect(() => renderWithProviders(<SbomCbom {...props} />)).toThrow();
    }
  );
});
