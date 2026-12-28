import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { queryClient } from '@irene/api';
import { SbomEndpoints } from '@irene/api/services/sbom/endpoints';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT, getIntl } from '@irene/translations/intl';
import type { ApiCryptoAssetDetail } from '@irene/api/services/sbom';

import {
  buildCryptoAsset,
  buildCryptoAssetOccurrence,
  buildCryptoCertificate,
  buildCryptoCertificateDetail,
} from '@tests/factories';

import { SbomCbomPage } from '@/features/sbom/pages/cbom';
import { cryptoAssetOptions } from '@/queries/sbom';
import { renderWithProviders } from '@tests/render';
import { mockCryptoAsset, mockCryptoAssets, mockCryptoAssetSummary } from '@tests/sbom';
import { server } from '@tests/server';

const SB_FILE_ID = 42;

/** Opens the page holding this asset alone, and waits for its row. */
async function openPageWith(asset: Pick<ApiCryptoAssetDetail, 'id' | 'name'>) {
  mockCryptoAssetSummary();
  mockCryptoAssets([buildCryptoAsset({ ...asset })]);
  renderWithProviders(<SbomCbomPage sbFileId={SB_FILE_ID} />);

  const row = (await screen.findByText(asset.name)).closest('tr');

  if (!row) {
    throw new Error(`"${asset.name}" is not in a table row`);
  }

  return row;
}

/** Opens the drawer for this asset by its row, and waits for its details. */
async function openDrawerFor(asset: ApiCryptoAssetDetail) {
  const row = await openPageWith(asset);

  await userEvent.click(row);

  const drawer = await screen.findByRole('dialog');

  await within(drawer).findByText(asset.reason);

  return drawer;
}

/** What the drawer states beside a label, or nothing where it leaves the label out. */
const valueOf = (drawer: HTMLElement, label: string) =>
  within(drawer)
    .queryAllByRole('term')
    .find((term) => term.textContent === label)?.nextElementSibling?.textContent;

describe('opening an asset', () => {
  it('opens from anywhere on its row', async () => {
    const asset = mockCryptoAsset();
    const drawer = await openDrawerFor(asset);

    expect(within(drawer).getByText(asset.name)).toBeInTheDocument();
  });

  it('opens from the arrow at the end of the row', async () => {
    const asset = mockCryptoAsset();
    const row = await openPageWith(asset);

    await userEvent.click(
      within(row).getByRole('button', {
        name: akMT('sbomModule.cbom.viewDetails', { name: asset.name }),
      })
    );

    expect(await screen.findByRole('dialog')).toHaveTextContent(asset.name);
  });

  it('opens from the keyboard, and shuts the same way', async () => {
    const user = userEvent.setup();
    const asset = mockCryptoAsset();
    const row = await openPageWith(asset);

    row.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('dialog')).toHaveTextContent(asset.name);

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('gives the focus back to the row it was opened from', async () => {
    const user = userEvent.setup();
    const asset = mockCryptoAsset();
    const row = await openPageWith(asset);

    await user.click(within(row).getByText(asset.name));
    await screen.findByRole('dialog');
    await user.click(screen.getByRole('button', { name: akMT('close') }));

    await waitFor(() => expect(row).toHaveFocus());
  });
});

describe('what the drawer states', () => {
  it('gives the rating, why it was given and what to do about it', async () => {
    const asset = mockCryptoAsset({
      strength: 'weak',
      quantum_status: 'vulnerable',
      quantum_level: 0,
      sources: ['app_code', 'open_source'],
    });

    const drawer = await openDrawerFor(asset);

    expect(valueOf(drawer, akMT('sbomModule.cbom.column.strength'))).toBe(
      akMT('sbomModule.cbom.strength.weak')
    );

    expect(valueOf(drawer, akMT('sbomModule.cbom.column.quantum'))).toBe(
      `${akMT('sbomModule.cbom.quantum.level', { level: 0 })} · ${akMT('sbomModule.cbom.quantum.vulnerable')}`
    );

    expect(valueOf(drawer, akMT('sbomModule.cbom.column.source'))).toBe(
      [akMT('sbomModule.cbom.source.appCode'), akMT('sbomModule.cbom.source.openSource')].join(', ')
    );

    expect(valueOf(drawer, akMT('sbomModule.cbom.details.reason'))).toBe(asset.reason);

    expect(valueOf(drawer, akMT('sbomModule.cbom.details.recommendation'))).toBe(
      asset.recommendation
    );
  });

  it('gives every property that applies', async () => {
    const asset = mockCryptoAsset({ key_size: 2048, iterations: 1000 });
    const drawer = await openDrawerFor(asset);

    expect(valueOf(drawer, akMT('sbomModule.cbom.details.primitive'))).toBe(asset.primitive);

    expect(valueOf(drawer, akMT('sbomModule.cbom.details.keySize'))).toBe(
      akMT('sbomModule.cbom.details.keySizeInBits', { bits: 2048 })
    );

    expect(valueOf(drawer, akMT('sbomModule.cbom.details.mode'))).toBe(asset.mode);
    expect(valueOf(drawer, akMT('sbomModule.cbom.details.padding'))).toBe(asset.padding);

    expect(valueOf(drawer, akMT('sbomModule.cbom.details.iterations'))).toBe(
      getIntl().formatNumber(1000)
    );
  });

  it('leaves out a property that does not, rather than showing it empty', async () => {
    const asset = mockCryptoAsset({
      primitive: '',
      recommendation: '',
      key_size: null,
      mode: '',
      padding: '',
      iterations: null,
    });

    const drawer = await openDrawerFor(asset);

    for (const label of [
      akMT('sbomModule.cbom.details.primitive'),
      akMT('sbomModule.cbom.details.recommendation'),
      akMT('sbomModule.cbom.details.keySize'),
      akMT('sbomModule.cbom.details.mode'),
      akMT('sbomModule.cbom.details.padding'),
      akMT('sbomModule.cbom.details.iterations'),
      akMT('sbomModule.cbom.details.subject'),
    ]) {
      expect(valueOf(drawer, label)).toBeUndefined();
    }
  });

  it('names every tool that found it', async () => {
    const asset = mockCryptoAsset({ detected_by: ['LIEF 1.0.0', 'Capstone 5.0.9'] });
    const drawer = await openDrawerFor(asset);

    expect(valueOf(drawer, akMT('sbomModule.cbom.details.detectedBy'))).toBe(
      asset.detected_by.join(', ')
    );
  });

  it('describes a certificate, and links nothing in it', async () => {
    const certificate = buildCryptoCertificate({ subject: 'CN=https://evil.test' });
    const asset = mockCryptoAsset(buildCryptoCertificateDetail({ certificate }));
    const drawer = await openDrawerFor(asset);

    expect(valueOf(drawer, akMT('sbomModule.cbom.details.subject'))).toBe(certificate.subject);
    expect(valueOf(drawer, akMT('sbomModule.cbom.details.issuer'))).toBe(certificate.issuer);

    expect(within(drawer).queryByRole('link')).not.toBeInTheDocument();
  });

  it.each([
    ['the first moment of a day', '2026-01-04T00:00:00Z', 'Jan 4, 2026'],
    ['the last moment of a day', '2027-02-03T23:59:59Z', 'Feb 3, 2027'],
  ])('dates %s as the certificate does, in any time zone', async (_case, moment, expected) => {
    const certificate = buildCryptoCertificate({
      not_valid_before: moment,
      not_valid_after: moment,
    });

    const drawer = await openDrawerFor(
      mockCryptoAsset(buildCryptoCertificateDetail({ certificate }))
    );

    expect(valueOf(drawer, akMT('sbomModule.cbom.details.validFrom'))).toBe(expected);
    expect(valueOf(drawer, akMT('sbomModule.cbom.details.validUntil'))).toBe(expected);
  });

  it('shows a certificate date it cannot read as it was sent', async () => {
    const certificate = buildCryptoCertificate({ not_valid_after: 'not a date' });
    const asset = mockCryptoAsset(buildCryptoCertificateDetail({ certificate }));
    const drawer = await openDrawerFor(asset);

    expect(valueOf(drawer, akMT('sbomModule.cbom.details.validUntil'))).toBe(
      certificate.not_valid_after
    );
  });
});

describe('where it was found', () => {
  it('states the place, the component, the source and how it was found', async () => {
    const place = buildCryptoAssetOccurrence({ source: 'third_party_sdk' });
    const asset = mockCryptoAsset({ occurrences: [place] });
    const drawer = await openDrawerFor(asset);
    const entry = within(drawer).getByText(place.location).closest('li');

    expect(entry).toHaveTextContent(place.component);
    expect(entry).toHaveTextContent(akMT('sbomModule.cbom.source.thirdPartySdk'));
    expect(entry).toHaveTextContent(place.how);
  });

  it('shows a source it has no wording for as it was sent', async () => {
    const place = buildCryptoAssetOccurrence({ source: 'firmware' });
    const drawer = await openDrawerFor(mockCryptoAsset({ occurrences: [place] }));

    expect(within(drawer).getByText(place.location).closest('li')).toHaveTextContent('firmware');
  });

  it('leaves the section out where no place was recorded', async () => {
    const asset = mockCryptoAsset({ occurrences: [], occurrences_count: 0 });
    const drawer = await openDrawerFor(asset);

    expect(
      within(drawer).queryByText(akMT('sbomModule.cbom.details.foundIn', { count: 0 }))
    ).not.toBeInTheDocument();
  });

  it('leaves the component out where the code was not matched to one', async () => {
    const place = buildCryptoAssetOccurrence({ component: '' });
    const drawer = await openDrawerFor(mockCryptoAsset({ occurrences: [place] }));

    expect(
      within(drawer).queryByText(akMT('sbomModule.cbom.details.component'))
    ).not.toBeInTheDocument();
  });

  it('opens on the first few places, and shows the rest when asked', async () => {
    const user = userEvent.setup();
    const occurrences = Array.from({ length: 8 }, () => buildCryptoAssetOccurrence());
    const drawer = await openDrawerFor(mockCryptoAsset({ occurrences }));
    const last = occurrences[7].location;

    expect(within(drawer).getByText(occurrences[4].location)).toBeInTheDocument();
    expect(within(drawer).queryByText(last)).not.toBeInTheDocument();

    await user.click(within(drawer).getByRole('button', { name: akMT('showMore') }));

    expect(within(drawer).getByText(last)).toBeInTheDocument();

    await user.click(within(drawer).getByRole('button', { name: akMT('showLess') }));

    expect(within(drawer).queryByText(last)).not.toBeInTheDocument();
  });

  it('says so where there are more places than the server listed, once all of those are shown', async () => {
    const user = userEvent.setup();
    const occurrences = Array.from({ length: 6 }, () => buildCryptoAssetOccurrence());

    const drawer = await openDrawerFor(mockCryptoAsset({ occurrences, occurrences_count: 540 }));

    expect(
      within(drawer).getByText(akMT('sbomModule.cbom.details.foundIn', { count: 540 }))
    ).toBeInTheDocument();

    const note = akMT('sbomModule.cbom.details.shownOfTotal', { shown: 6, total: 540 });

    expect(within(drawer).queryByText(note)).not.toBeInTheDocument();

    await user.click(within(drawer).getByRole('button', { name: akMT('showMore') }));

    expect(within(drawer).getByText(note)).toBeInTheDocument();
  });

  it('says nothing about missing places where all of them are listed', async () => {
    const drawer = await openDrawerFor(mockCryptoAsset());

    expect(
      within(drawer).queryByText(
        akMT('sbomModule.cbom.details.shownOfTotal', { shown: 1, total: 1 })
      )
    ).not.toBeInTheDocument();
  });
});

describe('while the details are on their way', () => {
  it('names the asset at once, from the row it was opened from', async () => {
    const asset = mockCryptoAsset();

    server.use(
      http.get(`*/${SbomEndpoints.cryptoAsset('*', asset.id)}`, async () => {
        await delay('infinite');
      })
    );

    await userEvent.click(await openPageWith(asset));

    const drawer = await screen.findByRole('dialog');

    expect(within(drawer).getByText(asset.name)).toBeInTheDocument();
    expect(within(drawer).getByRole('status', { name: akMT('loading') })).toBeInTheDocument();
  });

  it('keeps the details it has where reading them again fails', async () => {
    const user = userEvent.setup();
    const asset = mockCryptoAsset();
    const row = await openPageWith(asset);

    await user.click(row);
    await screen.findByText(asset.reason);

    server.use(
      http.get(`*/${SbomEndpoints.cryptoAsset('*', asset.id)}`, () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    const { queryKey } = cryptoAssetOptions(SB_FILE_ID, asset.id);

    await act(() => queryClient.refetchQueries({ queryKey }));

    expect(queryClient.getQueryState(queryKey)?.status).toBe('error');
    expect(screen.getByText(asset.reason)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('offers to read them again where the request fails', async () => {
    const user = userEvent.setup();
    const asset = mockCryptoAsset();

    server.use(
      http.get(
        `*/${SbomEndpoints.cryptoAsset('*', asset.id)}`,
        () => HttpResponse.json({}, { status: HTTP_STATUS_CODES.FORBIDDEN }),
        { once: true }
      )
    );

    await user.click(await openPageWith(asset));

    const drawer = await screen.findByRole('dialog');

    expect(await within(drawer).findByRole('alert')).toHaveTextContent(
      akMT('sbomModule.cbom.details.loadError')
    );

    await user.click(within(drawer).getByRole('button', { name: akMT('retry') }));

    expect(await within(drawer).findByText(asset.reason)).toBeInTheDocument();
  });
});
