import { configure, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom/endpoints';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';
import type { ApiCryptoAssetListRequest } from '@irene/api/services/sbom';

import { isScreenHeld, setHostDrawsTheWait } from '@/embed/screen-wait';
import { buildCryptoAsset, buildCryptoAssetTool } from '@tests/factories';
import { renderWithProviders } from '@tests/render';
import { mockCryptoAssets, mockCryptoAssetSummary } from '@tests/sbom';
import { server } from '@tests/server';

import { SbomCbomPage } from './index';

/* The list comes after two answers, one after the other, which can pass the usual second. */
configure({ asyncUtilTimeout: 4000 });

const SB_FILE_ID = 42;
const FIRST_PAGE = { limit: 25, offset: 0 };

const assetAddress = (assetId: number) => `/scans/${SB_FILE_ID}/crypto-assets/${assetId}`;

/** Opens the tab as its address has it, and gives what it reports for the address since. */
function openCbom(openedOn: Partial<ApiCryptoAssetListRequest> = {}) {
  const onRequestChange = vi.fn<(request: ApiCryptoAssetListRequest) => void>();

  const { unmount } = renderWithProviders(
    <SbomCbomPage
      sbFileId={SB_FILE_ID}
      openedOn={{ ...FIRST_PAGE, ...openedOn }}
      onRequestChange={onRequestChange}
      assetAddress={assetAddress}
    />
  );

  return { onRequestChange, unmount };
}

/** Stands in for the host, and gives the addresses it was asked to open. */
function mockHost() {
  const openAddress = vi.fn<(address: string) => void>();

  setHostNavigation(openAddress);
  onTestFinished(() => setHostNavigation());

  return openAddress;
}

/** The row holding this asset, once the list has arrived. */
const findRow = async (name: string) => {
  const row = (await screen.findByText(name)).closest('tr');

  if (!row) {
    throw new Error(`"${name}" is not in a table row`);
  }

  return row;
};

/** What opens the filter of a column, which says what it is set to where it is. */
const findFilter = (column: string, value?: string) =>
  screen.findByRole('button', {
    name: value
      ? akMT('sbomModule.cbom.filter.applied', { column, value })
      : akMT('sbomModule.cbom.filter.open', { column }),
  });

/** Opens the filter in the header of a column, and takes an option from it. */
async function filterBy(column: string, option: string) {
  const user = userEvent.setup();

  await user.click(await findFilter(column));
  await user.click(await screen.findByRole('radio', { name: option }));
}

/** Sets how many rows a page holds. */
async function setPageSize(size: number) {
  const user = userEvent.setup();

  await user.click(await screen.findByRole('combobox', { name: akMT('recordPerPage') }));
  await user.click(await screen.findByRole('option', { name: String(size) }));
}

/** Refuses a request until told to answer, so a retry can be seen to work. */
function failFirst(path: string) {
  server.use(
    http.get(`*/${path}`, () => HttpResponse.json({}, { status: HTTP_STATUS_CODES.FORBIDDEN }), {
      once: true,
    })
  );
}

describe('the summary bar', () => {
  it('counts every asset, then each type', async () => {
    const summary = mockCryptoAssetSummary();

    mockCryptoAssets([buildCryptoAsset()]);
    openCbom();

    const bar = await screen.findByRole('list', { name: akMT('sbomModule.cbom.totalComponents') });

    const counts = within(bar)
      .getAllByRole('listitem')
      .map((item) => item.textContent);

    expect(counts).toEqual([
      `${akMT('sbomModule.cbom.totalComponents')} - ${summary.total}`,
      `${akMT('sbomModule.cbom.assetType.algorithm')} - ${summary.by_type.algorithm}`,
      `${akMT('sbomModule.cbom.assetType.certificate')} - ${summary.by_type.certificate}`,
      `${akMT('sbomModule.cbom.assetType.protocol')} - ${summary.by_type.protocol}`,
      `${akMT('sbomModule.cbom.assetType.keyMaterial')} - ${summary.by_type.key_material}`,
    ]);
  });

  it('leaves out a type the file has none of, as the AI BoM bar does', async () => {
    mockCryptoAssetSummary({ by_type: { protocol: 0 } });
    mockCryptoAssets([buildCryptoAsset()]);
    openCbom();

    const bar = await screen.findByRole('list', { name: akMT('sbomModule.cbom.totalComponents') });

    expect(bar).not.toHaveTextContent(akMT('sbomModule.cbom.assetType.protocol'));
  });
});

describe('the incomplete result warning', () => {
  const findWarning = () => screen.findByRole('note', { name: warningTitle });
  const warningTitle = akMT('sbomModule.cbom.incomplete.title');

  it('stands above the counts and the list where code of the app was not read', async () => {
    const asset = buildCryptoAsset();

    mockCryptoAssetSummary({ is_incomplete: true });
    mockCryptoAssets([asset]);
    openCbom();

    const warning = await findWarning();
    const row = await findRow(asset.name);

    expect(warning).toHaveTextContent(akMT('sbomModule.cbom.incomplete.description'));
    expect(warning.compareDocumentPosition(row)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('stands above a file nothing was found in too', async () => {
    mockCryptoAssetSummary({
      is_incomplete: true,
      by_type: { algorithm: 0, certificate: 0, protocol: 0, key_material: 0 },
    });

    openCbom();

    expect(await findWarning()).toBeInTheDocument();
  });

  it('is not there where all of the code was read', async () => {
    const asset = buildCryptoAsset();

    mockCryptoAssetSummary({ is_incomplete: false });
    mockCryptoAssets([asset]);
    openCbom();
    await findRow(asset.name);

    expect(screen.queryByRole('note', { name: warningTitle })).not.toBeInTheDocument();
  });
});

describe('the line on what was checked', () => {
  const line = akMT('sbomModule.cbom.scope');

  it('stands above the list of a finished scan', async () => {
    const asset = buildCryptoAsset();

    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);
    openCbom();

    const row = await findRow(asset.name);
    const scope = screen.getByText(line);

    expect(scope.compareDocumentPosition(row)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('is there where a finished scan found nothing', async () => {
    mockCryptoAssetSummary({
      by_type: { algorithm: 0, certificate: 0, protocol: 0, key_material: 0 },
    });

    openCbom();

    expect(await screen.findByText(line)).toBeInTheDocument();
  });

  it.each([
    ['failed', akMT('sbomModule.cbom.failed.title')],
    ['not_scanned', akMT('sbomModule.cbom.notScanned.title')],
  ] as const)('is not there for a scan that is %s', async (scan_status, title) => {
    mockCryptoAssetSummary({ scan_status });
    openCbom();
    await screen.findByText(title);

    expect(screen.queryByText(line)).not.toBeInTheDocument();
  });
});

describe('the list', () => {
  it('names the columns the design gives it', async () => {
    mockCryptoAssetSummary();
    mockCryptoAssets([buildCryptoAsset()]);
    openCbom();

    const headers = (await screen.findAllByRole('columnheader')).map((th) => th.textContent);

    expect(headers).toEqual([
      akMT('sbomModule.cbom.column.asset'),
      akMT('sbomModule.cbom.column.type'),
      akMT('sbomModule.cbom.column.source'),
      akMT('sbomModule.cbom.column.strength'),
      akMT('sbomModule.cbom.column.quantum'),
      akMT('sbomModule.cbom.column.actions'),
    ]);
  });

  it('keeps the order the server answered in, which is weakest first', async () => {
    const assets = [buildCryptoAsset(), buildCryptoAsset(), buildCryptoAsset()];

    mockCryptoAssetSummary();
    mockCryptoAssets(assets);
    openCbom();

    await findRow(assets[0].name);

    const rows = screen.getAllByRole('row').slice(1);

    expect(rows.map((row) => row.textContent?.includes(assets[rows.indexOf(row)].name))).toEqual([
      true,
      true,
      true,
    ]);
  });

  it.each([
    ['algorithm', akMT('sbomModule.cbom.assetType.algorithm')],
    ['certificate', akMT('sbomModule.cbom.assetType.certificate')],
    ['protocol', akMT('sbomModule.cbom.assetType.protocol')],
    ['key_material', akMT('sbomModule.cbom.assetType.keyMaterial')],
  ] as const)('labels the type %s as %s', async (asset_type, label) => {
    const asset = buildCryptoAsset({ asset_type });

    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);
    openCbom();

    expect(within(await findRow(asset.name)).getByText(label)).toBeInTheDocument();
  });

  it.each([
    ['weak', akMT('sbomModule.cbom.strength.weak')],
    ['review', akMT('sbomModule.cbom.strength.review')],
    ['secure', akMT('sbomModule.cbom.strength.secure')],
  ] as const)('labels the strength %s as %s', async (strength, label) => {
    const asset = buildCryptoAsset({ strength });

    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);
    openCbom();

    expect(within(await findRow(asset.name)).getByText(label)).toBeInTheDocument();
  });

  it('joins every source an asset was found in, in the order they were given', async () => {
    const asset = buildCryptoAsset({
      sources: ['app_code', 'third_party_sdk', 'open_source', 'unknown'],
    });

    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);
    openCbom();

    const sources = [
      akMT('sbomModule.cbom.source.appCode'),
      akMT('sbomModule.cbom.source.thirdPartySdk'),
      akMT('sbomModule.cbom.source.openSource'),
      akMT('sbomModule.cbom.source.unknown'),
    ].join(', ');

    expect(within(await findRow(asset.name)).getByText(sources)).toBeInTheDocument();
  });

  it.each([
    [
      'a level it is safe at',
      'safe',
      5,
      `${akMT('sbomModule.cbom.quantum.level', { level: 5 })} · ${akMT('sbomModule.cbom.quantum.safe')}`,
    ],
    [
      'level 0, which is a level and not a missing one',
      'vulnerable',
      0,
      `${akMT('sbomModule.cbom.quantum.level', { level: 0 })} · ${akMT('sbomModule.cbom.quantum.vulnerable')}`,
    ],
    ['safe alone where the level is not known', 'safe', null, akMT('sbomModule.cbom.quantum.safe')],
    ['not applicable', 'not_applicable', null, akMT('sbomModule.cbom.quantum.notApplicable')],
  ] as const)('states %s', async (_case, quantum_status, quantum_level, expected) => {
    const asset = buildCryptoAsset({ quantum_status, quantum_level });

    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);
    openCbom();

    const cells = within(await findRow(asset.name)).getAllByRole('cell');

    expect(cells[4]).toHaveTextContent(new RegExp(`^${expected}$`));
  });

  it.each([
    ['protocol', akMT('sbomModule.cbom.quantum.dependsOnServer')],
    ['algorithm', akMT('sbomModule.cbom.quantum.unknown')],
    ['key_material', akMT('sbomModule.cbom.quantum.unknown')],
    ['certificate', akMT('sbomModule.cbom.quantum.unknown')],
  ] as const)('words an unknown verdict on a %s as "%s"', async (asset_type, expected) => {
    const asset = buildCryptoAsset({ asset_type, quantum_status: 'unknown', quantum_level: null });

    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);
    openCbom();

    const cells = within(await findRow(asset.name)).getAllByRole('cell');

    expect(cells[4]).toHaveTextContent(new RegExp(`^${expected}$`));
  });

  it('shows a name taken from the app as text, whatever markup it holds', async () => {
    const asset = buildCryptoAsset({ name: '<img src=x onerror=alert(1)> <a href="//evil">k</a>' });

    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);
    openCbom();

    const row = await findRow(asset.name);

    expect(row.querySelector('img')).toBeNull();

    expect(
      within(row)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'))
    ).toEqual([assetAddress(asset.id)]);
  });

  const level = (value: number, verdict: string) =>
    `${akMT('sbomModule.cbom.quantum.level', { level: value })} · ${verdict}`;

  const safe = akMT('sbomModule.cbom.quantum.safe');

  it.each([
    [
      akMT('sbomModule.cbom.column.source'),
      akMT('sbomModule.cbom.hint.source.summary'),
      [
        [akMT('sbomModule.cbom.source.appCode'), akMT('sbomModule.cbom.hint.source.appCode')],
        [
          akMT('sbomModule.cbom.source.thirdPartySdk'),
          akMT('sbomModule.cbom.hint.source.thirdPartySdk'),
        ],
        [akMT('sbomModule.cbom.source.openSource'), akMT('sbomModule.cbom.hint.source.openSource')],
        [akMT('sbomModule.cbom.source.unknown'), akMT('sbomModule.cbom.hint.source.unknown')],
      ],
    ],
    [
      akMT('sbomModule.cbom.column.strength'),
      akMT('sbomModule.cbom.hint.strength.summary'),
      [
        [akMT('sbomModule.cbom.strength.secure'), akMT('sbomModule.cbom.hint.strength.secure')],
        [akMT('sbomModule.cbom.strength.review'), akMT('sbomModule.cbom.hint.strength.review')],
        [akMT('sbomModule.cbom.strength.weak'), akMT('sbomModule.cbom.hint.strength.weak')],
      ],
    ],
    [
      akMT('sbomModule.cbom.column.quantum'),
      akMT('sbomModule.cbom.hint.quantum.summary'),
      [
        [
          akMT('sbomModule.cbom.quantum.notApplicable'),
          akMT('sbomModule.cbom.hint.quantum.notApplicable'),
        ],
        [
          level(0, akMT('sbomModule.cbom.quantum.vulnerable')),
          akMT('sbomModule.cbom.hint.quantum.level0'),
        ],
        [level(1, safe), akMT('sbomModule.cbom.hint.quantum.level1')],
        [level(2, safe), akMT('sbomModule.cbom.hint.quantum.level2')],
        [level(3, safe), akMT('sbomModule.cbom.hint.quantum.level3')],
        [level(4, safe), akMT('sbomModule.cbom.hint.quantum.level4')],
        [level(5, safe), akMT('sbomModule.cbom.hint.quantum.level5')],
        [safe, akMT('sbomModule.cbom.hint.quantum.safe')],
        [
          akMT('sbomModule.cbom.quantum.dependsOnServer'),
          akMT('sbomModule.cbom.hint.quantum.dependsOnServer'),
        ],
        [akMT('sbomModule.cbom.quantum.unknown'), akMT('sbomModule.cbom.hint.quantum.unknown')],
      ],
    ],
  ])(
    'explains every value of the %s column from its info icon',
    async (column, summary, values) => {
      const user = userEvent.setup();

      mockCryptoAssetSummary();
      mockCryptoAssets([buildCryptoAsset()]);
      openCbom();

      await user.click(
        await screen.findByRole('button', { name: akMT('sbomModule.cbom.hint.open', { column }) })
      );

      const hint = await screen.findByRole('dialog', { name: column });
      const terms = within(hint).getAllByRole('term');

      expect(within(hint).getByText(summary)).toBeInTheDocument();

      expect(terms.map((term) => [term.textContent, term.nextElementSibling?.textContent])).toEqual(
        values
      );

      await user.keyboard('{Escape}');

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    }
  );
});

describe('narrowing the list', () => {
  const type = akMT('sbomModule.cbom.column.type');
  const source = akMT('sbomModule.cbom.column.source');
  const strength = akMT('sbomModule.cbom.column.strength');

  /** Opens the list on two assets that no filter lets through together. */
  async function openTwoAssets() {
    const asked = buildCryptoAsset({
      asset_type: 'key_material',
      sources: ['third_party_sdk'],
      strength: 'weak',
    });

    const other = buildCryptoAsset({
      asset_type: 'protocol',
      sources: ['open_source'],
      strength: 'secure',
    });

    mockCryptoAssetSummary();

    const requests = mockCryptoAssets([asked, other]);

    openCbom();
    await findRow(other.name);

    return { asked, other, requests };
  }

  it.each([
    [type, akMT('sbomModule.cbom.filter.keyMaterial'), 'asset_type', 'key_material'],
    [source, akMT('sbomModule.cbom.source.thirdPartySdk'), 'source', 'third_party_sdk'],
    [strength, akMT('sbomModule.cbom.filter.weak'), 'strength', 'weak'],
  ])(
    'asks for one %s from the header of its column, and for all of them again',
    async (column, option, param, value) => {
      const user = userEvent.setup();
      const { asked, other, requests } = await openTwoAssets();

      expect((await findFilter(column)).closest('th')).toHaveTextContent(column);

      await filterBy(column, option);
      await waitFor(() => expect(screen.queryByText(other.name)).not.toBeInTheDocument());

      expect(await findRow(asked.name)).toBeInTheDocument();
      expect(requests.at(-1)?.get(param)).toBe(value);

      await user.click(await findFilter(column, option));

      expect(await screen.findByRole('radio', { name: option })).toBeChecked();

      await user.click(screen.getByRole('radio', { name: akMT('sbomModule.cbom.filter.all') }));

      expect(await findRow(other.name)).toBeInTheDocument();
      expect(await findFilter(column)).toBeInTheDocument();
    }
  );

  it('clears a filter from its own panel, which offers that only where it is set', async () => {
    const user = userEvent.setup();
    const { other } = await openTwoAssets();
    const clear = { name: akMT('sbomModule.cbom.filter.clear') };

    await user.click(await findFilter(strength));

    expect(await screen.findByRole('dialog', { name: strength })).toBeInTheDocument();
    expect(screen.queryByRole('button', clear)).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: akMT('sbomModule.cbom.filter.weak') }));
    await user.click(await findFilter(strength, akMT('sbomModule.cbom.filter.weak')));
    await user.click(await screen.findByRole('button', clear));

    expect(await findRow(other.name)).toBeInTheDocument();
    expect(await findFilter(strength)).toBeInTheDocument();
  });

  it('gives the focus back to the filter once a value is chosen', async () => {
    const { asked } = await openTwoAssets();

    await filterBy(strength, akMT('sbomModule.cbom.filter.weak'));
    await findRow(asked.name);

    expect(await findFilter(strength, akMT('sbomModule.cbom.filter.weak'))).toHaveFocus();
  });

  it('keeps the filters within reach where they leave nothing', async () => {
    const { other } = await openTwoAssets();
    const user = userEvent.setup();

    await filterBy(strength, akMT('sbomModule.cbom.filter.review'));

    expect(await screen.findByText(akMT('sbomModule.cbom.noResults.title'))).toBeInTheDocument();

    await user.click(await findFilter(strength, akMT('sbomModule.cbom.filter.review')));

    await user.click(
      await screen.findByRole('radio', { name: akMT('sbomModule.cbom.filter.secure') })
    );

    expect(await findRow(other.name)).toBeInTheDocument();
  });

  it('words the strengths as what to look for, which the chips have no room to', async () => {
    const user = userEvent.setup();

    await openTwoAssets();
    await user.click(await findFilter(strength));

    const options = (await screen.findAllByRole('radio')).map(
      (option) => option.closest('label')?.textContent
    );

    expect(options).toEqual([
      akMT('sbomModule.cbom.filter.all'),
      akMT('sbomModule.cbom.filter.weak'),
      akMT('sbomModule.cbom.filter.review'),
      akMT('sbomModule.cbom.filter.secure'),
    ]);
  });

  it('searches once the typing stops, not letter by letter', async () => {
    const user = userEvent.setup();
    const found = buildCryptoAsset({ name: 'AES-128-CBC' });
    const other = buildCryptoAsset({ name: 'TLS 1.2' });

    mockCryptoAssetSummary();

    const requests = mockCryptoAssets([found, other]);

    openCbom();
    await findRow(other.name);

    await user.type(
      screen.getByPlaceholderText(akMT('sbomModule.cbom.searchPlaceholder')),
      ' aes '
    );

    await waitFor(() => expect(screen.queryByText(other.name)).not.toBeInTheDocument());

    expect(await findRow(found.name)).toBeInTheDocument();
    expect(requests.map((params) => params.get('q'))).toEqual([null, 'aes']);
  });

  it('asks for everything again once the search is emptied', async () => {
    const user = userEvent.setup();
    const asset = buildCryptoAsset();

    mockCryptoAssetSummary();

    const requests = mockCryptoAssets([asset]);

    openCbom();
    await findRow(asset.name);

    const search = screen.getByPlaceholderText(akMT('sbomModule.cbom.searchPlaceholder'));

    await user.type(search, 'nothing is called this');
    await screen.findByText(akMT('sbomModule.cbom.noResults.title'));
    await user.clear(search);

    expect(await findRow(asset.name)).toBeInTheDocument();
    expect(requests.every((params) => params.get('q') !== '')).toBe(true);
  });

  it('goes back to the first page, since the page it was on may not exist any more', async () => {
    const user = userEvent.setup();
    const assets = Array.from({ length: 30 }, () => buildCryptoAsset({ strength: 'weak' }));

    mockCryptoAssetSummary();

    const requests = mockCryptoAssets(assets);

    openCbom();
    await findRow(assets[0].name);
    await user.click(screen.getByRole('button', { name: akMT('next') }));
    await findRow(assets[25].name);

    await filterBy(akMT('sbomModule.cbom.column.strength'), akMT('sbomModule.cbom.filter.weak'));
    await findRow(assets[0].name);

    expect(requests.map((params) => params.get('offset'))).toEqual(['0', '25', '0']);
  });

  it('says nothing matched, and clears every filter from there', async () => {
    const user = userEvent.setup();
    const asset = buildCryptoAsset({ strength: 'secure' });

    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);
    openCbom();
    await findRow(asset.name);

    await user.type(
      screen.getByPlaceholderText(akMT('sbomModule.cbom.searchPlaceholder')),
      'nothing is called this'
    );

    const notice = await screen.findByText(akMT('sbomModule.cbom.noResults.title'));

    expect(notice.closest('[role="status"]')).toBeInTheDocument();
    expect(screen.queryByText(akMT('sbomModule.cbom.empty.title'))).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: akMT('clearFilters') }));

    expect(await findRow(asset.name)).toBeInTheDocument();

    expect(screen.getByPlaceholderText(akMT('sbomModule.cbom.searchPlaceholder'))).toHaveValue('');
  });
});

describe('opening an asset', () => {
  /** Opens the list on one asset, and gives its row. */
  async function openListWith(asset = buildCryptoAsset()) {
    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);
    openCbom();

    const row = await findRow(asset.name);

    const link = within(row).getByRole('link', {
      name: akMT('sbomModule.cbom.viewDetails', { name: asset.name }),
    });

    return { row, link, address: assetAddress(asset.id) };
  }

  it('has the host open its page, once, from anywhere on its row and from the arrow', async () => {
    const openAddress = mockHost();
    const { row, link, address } = await openListWith();

    await userEvent.click(row);

    expect(openAddress.mock.calls).toEqual([[address]]);

    await userEvent.click(link);

    expect(openAddress.mock.calls).toEqual([[address], [address]]);
  });

  it.each(['{Enter}', ' '])(
    'has the host open its page from the keyboard with "%s"',
    async (key) => {
      const openAddress = mockHost();
      const { row, address } = await openListWith();

      row.focus();
      await userEvent.keyboard(key);

      expect(openAddress.mock.calls).toEqual([[address]]);
    }
  );

  it('gives the focus back to the row where the reader returns, and only then', async () => {
    const assets = [buildCryptoAsset(), buildCryptoAsset()];

    mockHost();
    mockCryptoAssetSummary();
    mockCryptoAssets(assets);

    const { unmount } = openCbom();

    expect(await findRow(assets[1].name)).not.toHaveFocus();

    await userEvent.click(await findRow(assets[1].name));
    unmount();

    const { unmount: unmountAgain } = openCbom();

    expect(await findRow(assets[1].name)).toHaveFocus();

    unmountAgain();
    openCbom();

    expect(await findRow(assets[1].name)).not.toHaveFocus();
  });

  it.each(['Meta', 'Control', 'Shift', 'Alt'])(
    'opens its page in a tab of its own where %s is held, as a link does',
    async (key) => {
      const user = userEvent.setup();
      const openAddress = mockHost();
      const openTab = vi.spyOn(window, 'open').mockReturnValue(null);
      const { row, link, address } = await openListWith();
      const isLeftToBrowser = vi.fn<(isLeft: boolean) => void>();

      /* The last to hear of a click, and what keeps the page of the test from being left. */
      const watchClicks = (event: Event) => {
        isLeftToBrowser(!event.defaultPrevented);
        event.preventDefault();
      };

      document.addEventListener('click', watchClicks);

      onTestFinished(() => {
        document.removeEventListener('click', watchClicks);
        openTab.mockRestore();
      });

      await user.keyboard(`{${key}>}`);
      await user.click(row);

      expect(openTab.mock.calls).toEqual([[address, '_blank', 'noopener']]);

      /* The browser follows the arrow by itself. */
      await user.click(link);
      await user.keyboard(`{/${key}}`);

      expect(isLeftToBrowser).toHaveBeenLastCalledWith(true);
      expect(openTab).toHaveBeenCalledOnce();
      expect(openAddress).not.toHaveBeenCalled();
    }
  );
});

describe('the address of the list', () => {
  it('opens on the page and the filters it is given', async () => {
    const asset = buildCryptoAsset({
      name: 'AES-128-CBC',
      asset_type: 'algorithm',
      sources: ['app_code'],
      strength: 'review',
    });

    mockCryptoAssetSummary();

    const requests = mockCryptoAssets([asset]);

    openCbom({
      q: 'aes',
      asset_type: 'algorithm',
      source: 'app_code',
      strength: 'review',
      limit: 10,
      offset: 0,
    });

    await findRow(asset.name);

    expect(Object.fromEntries(requests[0])).toEqual({
      q: 'aes',
      asset_type: 'algorithm',
      source: 'app_code',
      strength: 'review',
      limit: '10',
      offset: '0',
    });

    expect(screen.getByPlaceholderText(akMT('sbomModule.cbom.searchPlaceholder'))).toHaveValue(
      'aes'
    );

    expect(
      await findFilter(
        akMT('sbomModule.cbom.column.strength'),
        akMT('sbomModule.cbom.filter.review')
      )
    ).toBeInTheDocument();
  });

  it('reports every change of the page or the filters, and nothing before there is one', async () => {
    const user = userEvent.setup();
    const assets = Array.from({ length: 30 }, () => buildCryptoAsset({ strength: 'weak' }));

    mockCryptoAssetSummary();
    mockCryptoAssets(assets);

    const { onRequestChange } = openCbom();

    await findRow(assets[0].name);

    expect(onRequestChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: akMT('next') }));
    await findRow(assets[25].name);

    expect(onRequestChange).toHaveBeenLastCalledWith({ limit: 25, offset: 25 });

    await filterBy(akMT('sbomModule.cbom.column.strength'), akMT('sbomModule.cbom.filter.weak'));
    await findRow(assets[0].name);

    expect(onRequestChange).toHaveBeenLastCalledWith({ limit: 25, offset: 0, strength: 'weak' });
    expect(onRequestChange).toHaveBeenCalledTimes(2);
  });

  it('opens on the last page where it names one past the end, and keeps the filters', async () => {
    const assets = Array.from({ length: 30 }, () => buildCryptoAsset({ strength: 'weak' }));

    mockCryptoAssetSummary();
    mockCryptoAssets(assets);

    const { onRequestChange } = openCbom({ offset: 75, strength: 'weak' });

    expect(await findRow(assets[29].name)).toBeInTheDocument();
    expect(screen.queryByText(akMT('sbomModule.cbom.noResults.title'))).not.toBeInTheDocument();

    expect(onRequestChange.mock.calls).toEqual([[{ limit: 25, offset: 25, strength: 'weak' }]]);
  });

  it('says nothing matched where the filters it names leave nothing', async () => {
    mockCryptoAssetSummary();
    mockCryptoAssets([buildCryptoAsset({ strength: 'secure' })]);

    const { onRequestChange } = openCbom({ offset: 75, strength: 'weak' });

    expect(await screen.findByText(akMT('sbomModule.cbom.noResults.title'))).toBeInTheDocument();
    expect(onRequestChange).not.toHaveBeenCalled();
  });
});

describe('under the list', () => {
  const footer = (shown: number, total: number) =>
    akMT('sbomModule.cbom.shownOfTotal', { shown, total });

  const queryPages = () => screen.queryByRole('button', { name: akMT('next') });

  it('counts the rows, and offers no pages to a list that fits on one', async () => {
    const assets = Array.from({ length: 18 }, () => buildCryptoAsset());

    mockCryptoAssetSummary();
    mockCryptoAssets(assets);
    openCbom();
    await findRow(assets[17].name);

    expect(screen.getByText(footer(18, 18))).toBeInTheDocument();
    expect(queryPages()).not.toBeInTheDocument();
  });

  it('counts the rows of the page that is open out of them all', async () => {
    const user = userEvent.setup();
    const assets = Array.from({ length: 30 }, () => buildCryptoAsset());

    mockCryptoAssetSummary();
    mockCryptoAssets(assets);
    openCbom();
    await findRow(assets[0].name);

    expect(screen.getByText(footer(25, 30))).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: akMT('next') }));
    await findRow(assets[25].name);

    expect(screen.getByText(footer(5, 30))).toBeInTheDocument();
  });

  it('keeps the pages while the reader has chosen shorter ones', async () => {
    const weak = Array.from({ length: 12 }, () => buildCryptoAsset({ strength: 'weak' }));
    const secure = Array.from({ length: 18 }, () => buildCryptoAsset({ strength: 'secure' }));

    mockCryptoAssetSummary();
    mockCryptoAssets([...weak, ...secure]);
    openCbom();
    await findRow(weak[0].name);
    await setPageSize(10);
    await filterBy(akMT('sbomModule.cbom.column.strength'), akMT('sbomModule.cbom.filter.weak'));

    expect(await screen.findByText(footer(10, 12))).toBeInTheDocument();
    expect(queryPages()).toBeInTheDocument();
  });
});

describe('paging', () => {
  it('opens on 25 rows, as the other tabs do, and steps through the rest', async () => {
    const user = userEvent.setup();
    const assets = Array.from({ length: 30 }, () => buildCryptoAsset());

    mockCryptoAssetSummary();
    mockCryptoAssets(assets);
    openCbom();
    await findRow(assets[24].name);

    expect(screen.queryByText(assets[25].name)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: akMT('next') }));

    expect(await findRow(assets[25].name)).toBeInTheDocument();
    expect(screen.queryByText(assets[24].name)).not.toBeInTheDocument();
  });

  it('changes how many rows a page holds', async () => {
    const assets = Array.from({ length: 30 }, () => buildCryptoAsset());

    mockCryptoAssetSummary();
    mockCryptoAssets(assets);
    openCbom();
    await findRow(assets[24].name);

    await setPageSize(10);

    await waitFor(() => expect(screen.queryByText(assets[24].name)).not.toBeInTheDocument());

    expect(await findRow(assets[9].name)).toBeInTheDocument();
  });
});

describe('before there is a list', () => {
  it('holds the place of the page while it loads', async () => {
    server.use(
      http.get(`*/${SbomEndpoints.cryptoAssetSummary('*')}`, async () => {
        await delay('infinite');
      })
    );

    openCbom();

    expect(await screen.findByRole('status', { name: akMT('loading') })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('leaves the wait to the host while its own placeholder is up, then shows the list', async () => {
    const asset = buildCryptoAsset();

    setHostDrawsTheWait(true);
    onTestFinished(() => setHostDrawsTheWait(false));
    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);

    openCbom();

    expect(screen.queryByRole('status', { name: akMT('loading') })).not.toBeInTheDocument();
    expect(isScreenHeld()).toBe(true);

    expect(await findRow(asset.name)).toBeInTheDocument();
    expect(isScreenHeld()).toBe(false);
  });

  it('says a scan failed rather than showing a clean result, and asks for no list', async () => {
    const summary = mockCryptoAssetSummary({
      scan_status: 'failed',
      total: 0,
      by_type: { algorithm: 0, certificate: 0, protocol: 0, key_material: 0 },
    });

    const requests = mockCryptoAssets([]);

    openCbom();

    expect(await screen.findByText(akMT('sbomModule.cbom.failed.title'))).toBeInTheDocument();
    expect(screen.queryByText(akMT('sbomModule.cbom.empty.title'))).not.toBeInTheDocument();
    expect(screen.queryByText(akMT('sbomModule.cbom.totalComponents'))).not.toBeInTheDocument();
    expect(requests).toHaveLength(0);

    /* What it ran and could not look at is still worth reading, and may say why. */
    await userEvent.click(
      screen.getByRole('button', { name: akMT('sbomModule.cbom.detection.title') })
    );

    expect(await screen.findByText(summary.notes[0])).toBeInTheDocument();
  });

  it('says a file was never scanned, which is not the same as clean', async () => {
    mockCryptoAssetSummary({ scan_status: 'not_scanned', total: 0, tools: [], notes: [] });
    openCbom();

    expect(await screen.findByText(akMT('sbomModule.cbom.notScanned.title'))).toBeInTheDocument();
    expect(screen.queryByText(akMT('sbomModule.cbom.empty.title'))).not.toBeInTheDocument();
  });

  it('says a finished scan found nothing', async () => {
    mockCryptoAssetSummary({ total: 0, notes: [], unresolved_count: 0 });
    openCbom();

    expect(await screen.findByText(akMT('sbomModule.cbom.empty.description'))).toBeInTheDocument();
  });

  it('does not call a file clean where parts of it could not be checked', async () => {
    mockCryptoAssetSummary({ total: 0, unresolved_count: 3 });
    openCbom();

    expect(
      await screen.findByText(akMT('sbomModule.cbom.empty.partialDescription'))
    ).toBeInTheDocument();

    expect(screen.queryByText(akMT('sbomModule.cbom.empty.description'))).not.toBeInTheDocument();
  });
});

describe('a request that fails', () => {
  it('offers to read the summary again', async () => {
    const user = userEvent.setup();
    const asset = buildCryptoAsset();

    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);
    failFirst(SbomEndpoints.cryptoAssetSummary('*'));
    openCbom();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      akMT('sbomModule.cbom.loadError.title')
    );

    await user.click(screen.getByRole('button', { name: akMT('retry') }));

    expect(await findRow(asset.name)).toBeInTheDocument();
  });

  it('offers to read the list again, keeping the counts and the filters', async () => {
    const user = userEvent.setup();
    const asset = buildCryptoAsset();

    mockCryptoAssetSummary();
    mockCryptoAssets([asset]);
    failFirst(SbomEndpoints.cryptoAssets('*'));
    openCbom();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      akMT('sbomModule.cbom.loadError.title')
    );

    expect(screen.getByText(akMT('sbomModule.cbom.totalComponents'))).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText(akMT('sbomModule.cbom.searchPlaceholder'))
    ).toBeInTheDocument();

    expect(await findFilter(akMT('sbomModule.cbom.column.strength'))).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: akMT('retry') }));

    expect(await findRow(asset.name)).toBeInTheDocument();
  });
});

describe('how this was detected', () => {
  const findSection = () =>
    screen.findByRole('button', { name: akMT('sbomModule.cbom.detection.title') });

  it('is shut until it is asked for', async () => {
    const summary = mockCryptoAssetSummary();

    mockCryptoAssets([buildCryptoAsset()]);
    openCbom();

    expect(await findSection()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(summary.notes[0])).not.toBeInTheDocument();
  });

  it('names each tool with its version and purpose, and what the scan could not tell', async () => {
    const tool = buildCryptoAssetTool();
    const summary = mockCryptoAssetSummary({ tools: [tool], unresolved_count: 4 });

    mockCryptoAssets([buildCryptoAsset()]);
    openCbom();
    await userEvent.click(await findSection());

    const entry = (await screen.findByText(`${tool.name} ${tool.version}`)).closest('li');

    expect(entry).toHaveTextContent(tool.purpose);
    expect(screen.getByText(summary.notes[0])).toBeInTheDocument();

    expect(
      screen.getByText(akMT('sbomModule.cbom.detection.unresolved', { count: 4 }))
    ).toBeInTheDocument();
  });

  it('claims no limits where the scan reported none', async () => {
    mockCryptoAssetSummary({ notes: [], unresolved_count: 0 });
    mockCryptoAssets([buildCryptoAsset()]);
    openCbom();
    await userEvent.click(await findSection());

    expect(await screen.findByText(akMT('sbomModule.cbom.detection.tools'))).toBeInTheDocument();

    expect(screen.queryByText(akMT('sbomModule.cbom.detection.limits'))).not.toBeInTheDocument();
  });

  it('is left out where the scan reported nothing about itself', async () => {
    const asset = buildCryptoAsset();

    mockCryptoAssetSummary({ tools: [], notes: [], unresolved_count: 0 });
    mockCryptoAssets([asset]);
    openCbom();
    await findRow(asset.name);

    expect(
      screen.queryByRole('button', { name: akMT('sbomModule.cbom.detection.title') })
    ).not.toBeInTheDocument();
  });
});
