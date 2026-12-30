import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { useState } from 'react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { queryClient } from '@irene/api';
import { SbomEndpoints } from '@irene/api/services/sbom/endpoints';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT, getIntl } from '@irene/translations/intl';
import type { ApiCryptoAssetDetail } from '@irene/api/services/sbom';

import {
  buildCryptoAssetOccurrence,
  buildCryptoCertificate,
  buildCryptoCertificateDetail,
  buildCryptoGuide,
  buildCryptoReference,
} from '@tests/factories';

import { isScreenHeld, setHostDrawsTheWait } from '@/embed/screen-wait';
import { quantumResistanceLabel } from '@/features/sbom/pages/cbom/labels';
import { cryptoAssetOptions } from '@/queries/sbom';
import { renderWithProviders } from '@tests/render';
import { mockCryptoAsset } from '@tests/sbom';
import { server } from '@tests/server';

import { CryptoAssetPage } from './index';
import type { CryptoAssetTab } from './tabs';

const SB_FILE_ID = 42;
const PACKAGE_NAME = 'com.example.demohealth';
const LIST_ADDRESS = '/dashboard/sbom/apps/1/scans/42?bom=cbom';

/** Stands in for the host, which holds the open tab in its address and hands it back in. */
function Host({ assetId, openingTab }: { assetId: number; openingTab: CryptoAssetTab }) {
  const [tab, setTab] = useState(openingTab);

  return (
    <CryptoAssetPage
      sbFileId={SB_FILE_ID}
      assetId={assetId}
      packageName={PACKAGE_NAME}
      listAddress={LIST_ADDRESS}
      tab={tab}
      onTabChange={setTab}
    />
  );
}

const renderPage = (assetId: number, openingTab: CryptoAssetTab = 'overview') =>
  renderWithProviders(<Host assetId={assetId} openingTab={openingTab} />);

/** Opens the page on this asset, and waits for it to be named. */
async function openPageOf(asset: ApiCryptoAssetDetail, openingTab: CryptoAssetTab = 'overview') {
  renderPage(asset.id, openingTab);

  return screen.findByRole('heading', { level: 1 });
}

const section = (name: string) => screen.getByRole('region', { name });

/** What a section states beside a label, or nothing where it leaves the label out. */
const factOf = (label: string) =>
  within(section(akMT('sbomModule.cbom.details.assetDetails')))
    .queryAllByRole('term')
    .find((term) => term.textContent === label)?.nextElementSibling?.textContent;

const detectedIn = () => section(akMT('sbomModule.cbom.details.detectedIn'));
const strength = () => section(akMT('sbomModule.cbom.column.strength'));
const quantum = () => section(akMT('sbomModule.cbom.column.quantum'));

/** Answers the asset with this status, for as long as the test runs or just once. */
const refuse = (assetId: number, status: number, options?: { once: boolean }) =>
  server.use(
    http.get(
      `*/${SbomEndpoints.cryptoAsset('*', assetId)}`,
      () => HttpResponse.json({}, { status }),
      options
    )
  );

describe('the heading', () => {
  it('names the type and the asset, and shows a name from the app as text', async () => {
    const asset = mockCryptoAsset({
      asset_type: 'key_material',
      name: '<img src=x onerror=alert(1)> key',
    });

    const heading = await openPageOf(asset);

    expect(heading).toHaveTextContent(`key material :: ${asset.name}`);
    expect(heading.querySelector('img')).toBeNull();
  });
});

describe('the asset details', () => {
  it('gives every fact that applies, in words', async () => {
    const asset = mockCryptoAsset({
      asset_type: 'algorithm',
      sources: ['third_party_sdk'],
      primitive: 'kdf',
      hash: 'SHA-1',
      key_size: 2048,
      mode: 'gcm',
      padding: 'pkcs7',
      curve: 'secg/secp256r1',
      iterations: 1000,
      advised_iterations: 1_400_000,
      output_sizes: [128],
      kept_in: 'Android Keystore',
      detected_by: ['LIEF 1.0.0', 'Capstone 5.0.9'],
    });

    await openPageOf(asset);

    const facts = [
      [akMT('sbomModule.cbom.details.assetType'), akMT('sbomModule.cbom.assetType.algorithm')],
      [akMT('sbomModule.cbom.column.source'), akMT('sbomModule.cbom.source.thirdPartySdk')],
      [
        akMT('sbomModule.cbom.details.primitive'),
        akMT('sbomModule.cbom.details.primitives.keyDerivation'),
      ],
      [akMT('sbomModule.cbom.details.hash'), 'SHA-1'],
      [
        akMT('sbomModule.cbom.details.keySize'),
        akMT('sbomModule.cbom.details.keySizeInBits', { bits: 2048 }),
      ],
      [akMT('sbomModule.cbom.details.mode'), 'GCM'],
      [akMT('sbomModule.cbom.details.padding'), 'PKCS7'],
      [akMT('sbomModule.cbom.details.curve'), 'secp256r1'],
      [akMT('sbomModule.cbom.details.iterations'), getIntl().formatNumber(1000)],
      [akMT('sbomModule.cbom.details.advisedIterations'), getIntl().formatNumber(1_400_000)],
      [
        akMT('sbomModule.cbom.details.outputLength'),
        akMT('sbomModule.cbom.details.outputLengthInBytes', { bytes: 16 }),
      ],
      [akMT('sbomModule.cbom.details.keptIn'), 'Android Keystore'],
      [
        akMT('sbomModule.cbom.details.detectedBy'),
        akMT('sbomModule.cbom.details.staticAnalysisWith', { tools: 'LIEF 1.0.0, Capstone 5.0.9' }),
      ],
    ];

    expect(facts.map(([label]) => [label, factOf(label)])).toEqual(facts);
  });

  it('leaves out a fact that does not apply, rather than showing it empty', async () => {
    const asset = mockCryptoAsset({
      primitive: '',
      hash: '',
      key_size: null,
      mode: '',
      padding: '',
      curve: '',
      iterations: null,
      advised_iterations: null,
      output_sizes: [],
      kept_in: '',
      detected_by: [],
    });

    await openPageOf(asset);

    const labels = within(section(akMT('sbomModule.cbom.details.assetDetails')))
      .getAllByRole('term')
      .map((term) => term.textContent);

    expect(labels).toEqual([
      akMT('sbomModule.cbom.details.assetType'),
      akMT('sbomModule.cbom.column.source'),
      akMT('sbomModule.cbom.details.detectedBy'),
    ]);

    expect(factOf(akMT('sbomModule.cbom.details.detectedBy'))).toBe(
      akMT('sbomModule.cbom.details.staticAnalysis')
    );
  });

  it('leaves out what the format has no name for, which would say nothing', async () => {
    await openPageOf(mockCryptoAsset({ primitive: 'unknown', mode: 'other', padding: 'unknown' }));

    expect(factOf(akMT('sbomModule.cbom.details.primitive'))).toBeUndefined();
    expect(factOf(akMT('sbomModule.cbom.details.mode'))).toBeUndefined();
    expect(factOf(akMT('sbomModule.cbom.details.padding'))).toBeUndefined();
  });

  it('shows a primitive it has no wording for as it was sent, and no padding as none', async () => {
    await openPageOf(mockCryptoAsset({ primitive: 'combiner', padding: 'raw' }));

    expect(factOf(akMT('sbomModule.cbom.details.primitive'))).toBe('combiner');

    expect(factOf(akMT('sbomModule.cbom.details.padding'))).toBe(
      akMT('sbomModule.cbom.details.noPadding')
    );
  });

  it('gives every output length, in bits where it is not whole bytes', async () => {
    await openPageOf(mockCryptoAsset({ output_sizes: [128, 100] }));

    expect(factOf(akMT('sbomModule.cbom.details.outputLength'))).toBe(
      [
        akMT('sbomModule.cbom.details.outputLengthInBytes', { bytes: 16 }),
        akMT('sbomModule.cbom.details.keySizeInBits', { bits: 100 }),
      ].join(', ')
    );
  });

  it('describes a certificate, and links nothing in it', async () => {
    const certificate = buildCryptoCertificate({ subject: 'CN=https://evil.test' });

    await openPageOf(mockCryptoAsset(buildCryptoCertificateDetail({ certificate })));

    expect(factOf(akMT('sbomModule.cbom.details.subject'))).toBe(certificate.subject);
    expect(factOf(akMT('sbomModule.cbom.details.issuer'))).toBe(certificate.issuer);
    expect(factOf(akMT('sbomModule.cbom.details.keyType'))).toBe(certificate.key_type);
    expect(factOf(akMT('sbomModule.cbom.details.signatureHash'))).toBe(certificate.signature_hash);

    expect(
      within(section(akMT('sbomModule.cbom.details.assetDetails'))).queryByRole('link')
    ).not.toBeInTheDocument();
  });

  it.each([
    ['the first moment of a day', 'America/New_York', '2026-01-04T00:00:00Z', 'Jan 4, 2026'],
    ['the last moment of a day', 'Asia/Kolkata', '2027-02-03T23:59:59Z', 'Feb 3, 2027'],
    ['what is not a date', 'Asia/Kolkata', 'not a date', 'not a date'],
  ])('dates %s as the certificate does, also in %s', async (_case, zone, moment, expected) => {
    vi.stubEnv('TZ', zone);

    onTestFinished(() => {
      vi.unstubAllEnvs();
    });

    const certificate = buildCryptoCertificate({
      not_valid_before: moment,
      not_valid_after: moment,
    });

    await openPageOf(mockCryptoAsset(buildCryptoCertificateDetail({ certificate })));

    expect(factOf(akMT('sbomModule.cbom.details.validFrom'))).toBe(expected);
    expect(factOf(akMT('sbomModule.cbom.details.validUntil'))).toBe(expected);
  });
});

describe('the overview', () => {
  it('says what the asset is', async () => {
    const guide = buildCryptoGuide();

    await openPageOf(mockCryptoAsset({ guide }));

    expect(section(akMT('sbomModule.cbom.details.overview'))).toHaveTextContent(guide.overview);
  });
});

describe('where it was detected', () => {
  it('puts the asset under each library it is in, under the app', async () => {
    const [first, second] = [
      buildCryptoAssetOccurrence({ source: 'third_party_sdk' }),
      buildCryptoAssetOccurrence({ source: 'third_party_sdk', package: '' }),
    ];

    const asset = mockCryptoAsset({ strength: 'weak', occurrences: [first, second, first] });

    await openPageOf(asset);

    const tree = within(detectedIn()).getByRole('group');
    const libraries = within(tree).getAllByRole('list')[0].children;

    expect(within(tree).getByText(PACKAGE_NAME)).toBeInTheDocument();
    expect(libraries).toHaveLength(2);
    expect(libraries[0]).toHaveTextContent(first.package);
    expect(libraries[1]).toHaveTextContent(second.component);

    for (const library of libraries) {
      expect(library).toHaveTextContent(asset.name);
      expect(library).toHaveTextContent(akMT('sbomModule.cbom.strength.weak'));
    }
  });

  it.each([
    ['is not in a library', { component: '', package: '' }],
    ['is named after the app', { component: PACKAGE_NAME, package: '' }],
  ])('puts it right under the app where the app’s own code %s', async (_case, place) => {
    const asset = mockCryptoAsset({
      occurrences: [buildCryptoAssetOccurrence({ source: 'app_code', ...place })],
    });

    await openPageOf(asset);

    const [top] = within(within(detectedIn()).getByRole('group')).getAllByRole('list');

    expect(within(top).queryByRole('list')).not.toBeInTheDocument();
    expect(top).toHaveTextContent(asset.name);
  });

  it('says whose code it is where the library has no name', async () => {
    const place = buildCryptoAssetOccurrence({ source: 'unknown', component: '', package: '' });

    await openPageOf(mockCryptoAsset({ occurrences: [place] }));

    expect(within(detectedIn()).getByRole('group')).toHaveTextContent(
      akMT('sbomModule.cbom.source.unknown')
    );
  });

  it('states each place with its call and address, then the library and how it was found', async () => {
    const place = buildCryptoAssetOccurrence({ offset: 0x2f3a8 });

    await openPageOf(mockCryptoAsset({ occurrences: [place] }));

    const entry = within(detectedIn()).getByText(`${place.location}: ${place.call} @0x2f3a8`);

    expect(entry.closest('li')).toHaveTextContent(place.component);
    expect(entry.closest('li')).toHaveTextContent(place.how);
  });

  it('states a place that is not a call by its location alone', async () => {
    const place = buildCryptoAssetOccurrence({ call: '', code: '', offset: null });

    await openPageOf(mockCryptoAsset({ occurrences: [place] }));

    expect(within(detectedIn()).getByText(place.location)).toBeInTheDocument();

    expect(
      within(detectedIn()).queryByText(akMT('sbomModule.cbom.details.codeContext'))
    ).not.toBeInTheDocument();
  });

  it('shows each different call once, with how many places it is in', async () => {
    const [often, once] = ['Cipher.getInstance("AES")', 'Cipher.getInstance("DES")'];

    await openPageOf(
      mockCryptoAsset({
        occurrences: [often, once, often].map((code) => buildCryptoAssetOccurrence({ code })),
      })
    );

    const extracts = [often, once].map((code) => within(detectedIn()).getByText(code));

    expect(extracts[0].closest('li')).toHaveTextContent(
      akMT('sbomModule.cbom.details.usedIn', { count: 2 })
    );

    expect(extracts[1].closest('li')).toHaveTextContent(
      akMT('sbomModule.cbom.details.usedIn', { count: 1 })
    );
  });

  it('does not count the places of the only call, which the list above already does', async () => {
    await openPageOf(mockCryptoAsset({ occurrences: [buildCryptoAssetOccurrence()] }));

    expect(
      within(detectedIn()).queryByText(akMT('sbomModule.cbom.details.usedIn', { count: 1 }))
    ).not.toBeInTheDocument();
  });

  it('opens on the first few places, and shows the rest when asked', async () => {
    const user = userEvent.setup();

    const occurrences = Array.from({ length: 8 }, () =>
      buildCryptoAssetOccurrence({ call: '', offset: null, code: 'digest()', package: 'pkg:a/b' })
    );

    await openPageOf(mockCryptoAsset({ occurrences }));

    expect(within(detectedIn()).getByText(occurrences[4].location)).toBeInTheDocument();
    expect(within(detectedIn()).queryByText(occurrences[7].location)).not.toBeInTheDocument();

    await user.click(
      within(detectedIn()).getByRole('button', { name: new RegExp(akMT('showMore')) })
    );

    expect(within(detectedIn()).getByText(occurrences[7].location)).toBeInTheDocument();

    await user.click(
      within(detectedIn()).getByRole('button', { name: new RegExp(akMT('showLess')) })
    );

    expect(within(detectedIn()).queryByText(occurrences[7].location)).not.toBeInTheDocument();
  });

  it('says so where there are more places than the server listed', async () => {
    const asset = mockCryptoAsset({ occurrences_count: 540 });

    await openPageOf(asset);

    expect(detectedIn()).toHaveTextContent(
      akMT('sbomModule.cbom.details.occurrences', { count: 540 })
    );

    expect(detectedIn()).toHaveTextContent(
      akMT('sbomModule.cbom.details.shownOfTotal', { shown: 1, total: 540 })
    );
  });

  it('does not count the places of a call where the server did not list them all', async () => {
    const occurrences = [
      buildCryptoAssetOccurrence({ code: 'digest(first)' }),
      buildCryptoAssetOccurrence({ code: 'digest(second)' }),
    ];

    await openPageOf(mockCryptoAsset({ occurrences, occurrences_count: 540 }));

    expect(detectedIn()).toHaveTextContent('digest(first)');

    expect(detectedIn()).not.toHaveTextContent(
      akMT('sbomModule.cbom.details.usedIn', { count: 1 })
    );
  });

  it('calls the app by what it is where the host has no name for it', async () => {
    const asset = mockCryptoAsset({ sources: ['app_code'] });

    renderWithProviders(
      <CryptoAssetPage
        sbFileId={SB_FILE_ID}
        assetId={asset.id}
        packageName=""
        listAddress={LIST_ADDRESS}
        tab="overview"
        onTabChange={vi.fn()}
      />
    );

    await screen.findByRole('heading', { level: 1 });

    expect(within(detectedIn()).getByRole('group').querySelector('summary')).toHaveTextContent(
      akMT('sbomModule.cbom.source.appCode')
    );
  });

  it('leaves the section out where no place was recorded', async () => {
    await openPageOf(mockCryptoAsset({ occurrences: [], occurrences_count: 0 }));

    expect(
      screen.queryByRole('region', { name: akMT('sbomModule.cbom.details.detectedIn') })
    ).not.toBeInTheDocument();
  });
});

describe('the current strength', () => {
  it('gives the rating, why, the rule, what to do, how to confirm it and where to read more', async () => {
    const guide = buildCryptoGuide();
    const asset = mockCryptoAsset({ strength: 'weak', sources: ['third_party_sdk'], guide });

    await openPageOf(asset);

    for (const text of [
      akMT('sbomModule.cbom.strength.weak'),
      guide.reason,
      `${asset.rule} · ${guide.title}`,
      guide.intro,
      guide.confirm,
    ]) {
      expect(strength()).toHaveTextContent(text);
    }

    const [steps, references] = within(strength()).getAllByRole('list');

    expect(
      within(steps)
        .getAllByRole('listitem')
        .map((step) => step.textContent)
    ).toEqual(guide.steps);

    expect(
      within(references)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href'), link.getAttribute('target')])
    ).toEqual(guide.references.map(({ title, url }) => [title, url, '_blank']));
  });

  it.each([
    ['third_party_sdk', akMT('sbomModule.cbom.details.requestVendor')],
    ['unknown', akMT('sbomModule.cbom.details.requestVendor')],
    ['open_source', akMT('sbomModule.cbom.details.requestProject')],
  ] as const)('copies the request for an asset in %s code', async (source, title) => {
    const user = userEvent.setup();
    const guide = buildCryptoGuide();

    await openPageOf(mockCryptoAsset({ sources: [source], guide }));

    expect(strength()).toHaveTextContent(guide.requests[0].text);

    await user.click(
      within(strength()).getByRole('button', {
        name: akMT('sbomModule.cbom.details.copyRequest', { request: title }),
      })
    );

    expect(await navigator.clipboard.readText()).toBe(guide.requests[0].text);
    expect(await within(strength()).findByText(akMT('copied'))).toBeInTheDocument();
  });

  it('names whom each request is for where there is more than one', async () => {
    const requests = [
      { owner: 'AppsFlyer', text: 'first request' },
      { owner: '', text: 'second request' },
    ];

    await openPageOf(
      mockCryptoAsset({ sources: ['third_party_sdk'], guide: buildCryptoGuide({ requests }) })
    );

    const title = akMT('sbomModule.cbom.details.requestVendor');

    expect(strength()).toHaveTextContent(
      akMT('sbomModule.cbom.details.requestFor', { request: title, owner: 'AppsFlyer' })
    );

    expect(within(strength()).getByText(title)).toBeInTheDocument();
  });

  it('says so where the browser does not let it copy', async () => {
    const user = userEvent.setup();

    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('not allowed'));

    await openPageOf(mockCryptoAsset({ guide: buildCryptoGuide() }));
    await user.click(within(strength()).getByText(akMT('copy')));

    expect(await within(strength()).findByText(akMT('failedToCopy'))).toBeInTheDocument();
  });

  it('asks for nothing where there is nothing to fix', async () => {
    const guide = buildCryptoGuide({ steps: [], requests: [], confirm: '', references: [] });

    await openPageOf(mockCryptoAsset({ strength: 'secure', guide }));

    expect(strength()).toHaveTextContent(guide.intro);
    expect(within(strength()).queryByRole('list')).not.toBeInTheDocument();
    expect(within(strength()).queryByRole('button')).not.toBeInTheDocument();

    expect(strength()).not.toHaveTextContent(akMT('sbomModule.cbom.details.confirm'));
    expect(strength()).not.toHaveTextContent(akMT('sbomModule.cbom.details.references'));
  });

  it('falls back on the words of the scanner for a result from before there were rules', async () => {
    const asset = mockCryptoAsset({ guide: null, rule: '', rule_title: '' });

    await openPageOf(asset);

    expect(strength()).toHaveTextContent(asset.reason);
    expect(strength()).toHaveTextContent(asset.recommendation);
    expect(strength()).not.toHaveTextContent(akMT('sbomModule.cbom.details.rule'));

    expect(
      screen.queryByRole('region', { name: akMT('sbomModule.cbom.details.overview') })
    ).not.toBeInTheDocument();
  });

  it('leaves the advice out where the scanner gave none either', async () => {
    await openPageOf(mockCryptoAsset({ guide: null, recommendation: '' }));

    expect(strength()).not.toHaveTextContent(akMT('sbomModule.cbom.details.actions'));
  });
});

describe('the quantum security resistance', () => {
  const openTab = async () =>
    userEvent.click(
      await screen.findByRole('tab', { name: akMT('sbomModule.cbom.column.quantum') })
    );

  it('is a tab of its own, which explains the rating of this asset', async () => {
    const guide = buildCryptoGuide();

    await openPageOf(mockCryptoAsset({ quantum_status: 'vulnerable', quantum_level: 0, guide }));

    expect(
      screen.queryByRole('region', { name: akMT('sbomModule.cbom.column.quantum') })
    ).not.toBeInTheDocument();

    await openTab();

    expect(quantum()).toHaveTextContent(
      `${akMT('sbomModule.cbom.quantum.level', { level: 0 })} · ${akMT('sbomModule.cbom.quantum.vulnerable')}`
    );

    expect(quantum()).toHaveTextContent(
      `${akMT('sbomModule.cbom.quantum.verdict.vulnerable')} ${guide.quantum.explanation}`
    );

    expect(quantum()).toHaveTextContent(guide.quantum.advice);
    expect(quantum()).toHaveTextContent(akMT('sbomModule.cbom.quantum.nist.informational'));

    expect(
      within(quantum())
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'))
    ).toEqual(guide.quantum.references.map(({ url }) => url));

    expect(
      screen.queryByRole('region', { name: akMT('sbomModule.cbom.column.strength') })
    ).not.toBeInTheDocument();
  });

  it('opens on that tab where the address says so', async () => {
    await openPageOf(mockCryptoAsset(), 'quantum');

    expect(quantum()).toBeInTheDocument();
  });

  it('explains every level, and marks the one of this asset', async () => {
    await openPageOf(mockCryptoAsset({ quantum_status: 'safe', quantum_level: 3 }), 'quantum');

    const rows = within(quantum()).getAllByRole('row').slice(1);

    expect(rows.map((row) => row.firstElementChild?.textContent?.[0])).toEqual([
      '0',
      '1',
      '2',
      '3',
      '4',
      '5',
    ]);

    expect(rows.filter((row) => row.getAttribute('aria-current') === 'true')).toEqual([rows[3]]);
  });

  it.each([
    [0, akMT('sbomModule.cbom.quantum.nist.level0')],
    [5, akMT('sbomModule.cbom.quantum.nist.level5')],
  ])('says beside the verdict what level %s of this asset stands for', async (level, meaning) => {
    await openPageOf(mockCryptoAsset({ quantum_level: level }), 'quantum');

    expect(quantum()).toHaveTextContent(
      `${akMT('sbomModule.cbom.quantum.nist.ofAsset', { level })} ${meaning}`
    );
  });

  it.each([
    ['none', null],
    ['one that is newer than this page', 6],
  ])('states and marks no level for an asset that has %s', async (_, quantum_level) => {
    await openPageOf(mockCryptoAsset({ quantum_status: 'safe', quantum_level }), 'quantum');

    [0, 1, 2, 3, 4, 5, 6].forEach((level) =>
      expect(quantum()).not.toHaveTextContent(
        akMT('sbomModule.cbom.quantum.nist.ofAsset', { level })
      )
    );

    expect(
      within(quantum())
        .getAllByRole('row')
        .filter((row) => row.hasAttribute('aria-current'))
    ).toEqual([]);
  });

  it.each([
    ['green', 'safe', 5, 'text-success', akMT('sbomModule.cbom.quantum.verdict.safe')],
    [
      'purple',
      'vulnerable',
      0,
      'text-quantum-vulnerable',
      akMT('sbomModule.cbom.quantum.verdict.vulnerable'),
    ],
    [
      'grey',
      'not_applicable',
      null,
      'border-border',
      akMT('sbomModule.cbom.quantum.verdict.other', {
        verdict: akMT('sbomModule.cbom.quantum.notApplicable'),
      }),
    ],
    [
      'grey',
      'unknown',
      null,
      'border-border',
      akMT('sbomModule.cbom.quantum.verdict.other', {
        verdict: akMT('sbomModule.cbom.quantum.unknown'),
      }),
    ],
  ] as const)(
    'rates in %s an asset that is %s',
    async (_, quantum_status, quantum_level, color, verdict) => {
      const asset = mockCryptoAsset({ asset_type: 'algorithm', quantum_status, quantum_level });

      await openPageOf(asset, 'quantum');

      expect(
        within(quantum()).getByText(quantumResistanceLabel(asset)).closest('[data-slot="chip"]')
      ).toHaveClass(color);

      expect(within(quantum()).getByText(verdict, { selector: 'strong' })).toBeInTheDocument();
    }
  );

  it.each([
    ['algorithm', 'not_applicable', null, akMT('sbomModule.cbom.hint.quantum.notApplicable')],
    ['algorithm', 'vulnerable', 0, akMT('sbomModule.cbom.hint.quantum.level0')],
    ['algorithm', 'vulnerable', null, akMT('sbomModule.cbom.hint.quantum.level0')],
    ['algorithm', 'safe', 5, akMT('sbomModule.cbom.hint.quantum.level5')],
    ['certificate', 'safe', null, akMT('sbomModule.cbom.hint.quantum.safe')],
    ['protocol', 'unknown', null, akMT('sbomModule.cbom.hint.quantum.dependsOnServer')],
    ['key_material', 'unknown', null, akMT('sbomModule.cbom.hint.quantum.unknown')],
  ] as const)(
    'explains a %s that is %s at level %s where the result has no text for it',
    async (asset_type, quantum_status, quantum_level, expected) => {
      await openPageOf(
        mockCryptoAsset({ asset_type, quantum_status, quantum_level, guide: null }),
        'quantum'
      );

      expect(quantum()).toHaveTextContent(expected);

      expect(within(quantum()).getByRole('link')).toHaveAttribute(
        'href',
        expect.stringContaining('csrc.nist.gov')
      );
    }
  );

  it('leaves the advice out where there is nothing to plan', async () => {
    const guide = buildCryptoGuide({
      quantum: { explanation: 'It is safe.', advice: '', references: [buildCryptoReference()] },
    });

    await openPageOf(mockCryptoAsset({ guide }), 'quantum');

    expect(within(quantum()).queryByText('', { selector: 'p' })).not.toBeInTheDocument();
  });
});

describe('before there is an asset to show', () => {
  it('holds the place of the page while it loads', async () => {
    const asset = mockCryptoAsset();

    server.use(
      http.get(`*/${SbomEndpoints.cryptoAsset('*', asset.id)}`, async () => {
        await delay('infinite');
      })
    );

    renderPage(asset.id);

    expect(await screen.findByRole('status', { name: akMT('loading') })).toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('leaves the wait to the host while its own placeholder is up', async () => {
    const asset = mockCryptoAsset();

    setHostDrawsTheWait(true);
    onTestFinished(() => setHostDrawsTheWait(false));
    renderPage(asset.id);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(isScreenHeld()).toBe(true);

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(asset.name);
    expect(isScreenHeld()).toBe(false);
  });

  it('offers to read the asset again where the request fails', async () => {
    const user = userEvent.setup();
    const asset = mockCryptoAsset();

    refuse(asset.id, HTTP_STATUS_CODES.FORBIDDEN, { once: true });
    renderPage(asset.id);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      akMT('sbomModule.cbom.details.loadError.title')
    );

    await user.click(screen.getByRole('button', { name: akMT('retry') }));

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(asset.name);
  });

  it('sends the reader to the list, through the host, where the scan does not have the asset', async () => {
    const asset = mockCryptoAsset();
    const openAddress = vi.fn();

    setHostNavigation(openAddress);
    onTestFinished(() => setHostNavigation());
    refuse(asset.id, HTTP_STATUS_CODES.NOT_FOUND);
    renderPage(asset.id);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      akMT('sbomModule.cbom.details.notFound.title')
    );

    const link = screen.getByRole('link', {
      name: akMT('sbomModule.cbom.details.notFound.action'),
    });

    expect(link).toHaveAttribute('href', LIST_ADDRESS);

    await userEvent.click(link);

    expect(openAddress).toHaveBeenCalledExactlyOnceWith(LIST_ADDRESS);
  });

  it('keeps the asset it has where reading it again fails', async () => {
    const asset = mockCryptoAsset();

    await openPageOf(asset);
    refuse(asset.id, HTTP_STATUS_CODES.FORBIDDEN);

    const { queryKey } = cryptoAssetOptions(SB_FILE_ID, asset.id);

    await act(() => queryClient.refetchQueries({ queryKey }));

    await waitFor(() => expect(queryClient.getQueryState(queryKey)?.status).toBe('error'));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(asset.name);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
