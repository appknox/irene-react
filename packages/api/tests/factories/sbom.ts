import { faker } from '@faker-js/faker';

import type {
  ApiCryptoAsset,
  ApiCryptoAssetDetail,
  ApiCryptoAssetOccurrence,
  ApiCryptoAssetSummary,
  ApiCryptoAssetTool,
  ApiCryptoAssetType,
  ApiCryptoCertificate,
  ApiCryptoGuide,
  ApiCryptoReference,
  ApiCryptoSource,
  ApiCryptoStrength,
} from '@irene/api/services/sbom';

const ASSET_TYPES: ApiCryptoAssetType[] = ['algorithm', 'certificate', 'protocol', 'key_material'];
const SOURCES: ApiCryptoSource[] = ['app_code', 'third_party_sdk', 'open_source', 'unknown'];
const STRENGTHS: ApiCryptoStrength[] = ['weak', 'review', 'secure'];

/** One row of the list: what was found, whose code it is in, and how it is rated. */
export const buildCryptoAsset = (overrides: Partial<ApiCryptoAsset> = {}): ApiCryptoAsset => ({
  id: faker.number.int({ min: 1, max: 99_999 }),
  name: `${faker.string.alpha({ length: 3, casing: 'upper' })}-${faker.string.uuid()}`,
  asset_type: faker.helpers.arrayElement(ASSET_TYPES),
  sources: [faker.helpers.arrayElement(SOURCES)],
  strength: faker.helpers.arrayElement(STRENGTHS),
  quantum_status: 'safe',
  quantum_level: faker.number.int({ min: 1, max: 5 }),
  ...overrides,
});

/** One place in the app an asset was found. */
export const buildCryptoAssetOccurrence = (
  overrides: Partial<ApiCryptoAssetOccurrence> = {}
): ApiCryptoAssetOccurrence => ({
  location: `${faker.system.directoryPath()}/${faker.string.uuid()}.smali`,
  component: faker.internet.domainName(),
  package: `pkg:maven/${faker.string.uuid()}@${faker.system.semver()}`,
  source: faker.helpers.arrayElement(SOURCES),
  how: faker.lorem.sentence(),
  call: `${faker.string.uuid()}.getInstance`,
  code: `getInstance("${faker.string.uuid()}")`,
  offset: faker.number.int({ min: 1, max: 99_999 }),
  ...overrides,
});

/** The certificate an asset of that type carries. */
export const buildCryptoCertificate = (
  overrides: Partial<ApiCryptoCertificate> = {}
): ApiCryptoCertificate => ({
  role: faker.helpers.arrayElement(['app signing', 'bundled', 'pinned leaf']),
  subject: `CN=${faker.internet.domainName()}`,
  issuer: `CN=${faker.company.name()}`,
  not_valid_before: faker.date.past().toISOString(),
  not_valid_after: faker.date.future().toISOString(),
  key_type: faker.string.alpha({ length: 4, casing: 'upper' }),
  signature_hash: `SHA-${faker.number.int({ min: 1, max: 999 })}`,
  ...overrides,
});

/** One public document to read more in. */
export const buildCryptoReference = (
  overrides: Partial<ApiCryptoReference> = {}
): ApiCryptoReference => ({
  title: faker.lorem.sentence(),
  url: faker.internet.url(),
  ...overrides,
});

/** What a weak asset in a vendor's code is and what to do about it, with every part filled in. */
export const buildCryptoGuide = (overrides: Partial<ApiCryptoGuide> = {}): ApiCryptoGuide => ({
  title: faker.lorem.sentence(),
  overview: faker.lorem.paragraph(),
  reason: faker.lorem.paragraph(),
  intro: faker.lorem.sentence(),
  steps: [faker.lorem.sentence(), faker.lorem.sentence()],
  requests: [{ owner: faker.company.name(), text: faker.lorem.paragraph() }],
  confirm: faker.lorem.sentence(),
  references: [buildCryptoReference(), buildCryptoReference()],
  quantum: {
    explanation: faker.lorem.paragraph(),
    advice: faker.lorem.sentence(),
    references: [buildCryptoReference(), buildCryptoReference()],
  },
  ...overrides,
});

/** Everything known about an algorithm, with every field that can apply to one filled in. */
export const buildCryptoAssetDetail = (
  overrides: Partial<ApiCryptoAssetDetail> = {}
): ApiCryptoAssetDetail => {
  const occurrences = overrides.occurrences ?? [buildCryptoAssetOccurrence()];

  return {
    ...buildCryptoAsset({ asset_type: 'algorithm' }),
    primitive: 'kdf',
    rule: `CBOM-${faker.string.alpha({ length: 3, casing: 'upper' })}-001`,
    rule_title: faker.lorem.sentence(),
    reason: faker.lorem.sentence(),
    recommendation: faker.lorem.sentence(),
    key_size: faker.helpers.arrayElement([56, 128, 256, 2048]),
    mode: faker.string.alpha({ length: 5, casing: 'upper' }),
    padding: faker.string.alpha({ length: 6, casing: 'upper' }),
    curve: `secg/${faker.string.alphanumeric(8)}`,
    hash: `SHA-${faker.number.int({ min: 1, max: 999 })}`,
    iterations: faker.number.int({ min: 1_000, max: 99_999 }),
    advised_iterations: faker.number.int({ min: 100_000, max: 999_999 }),
    output_sizes: [faker.helpers.arrayElement([128, 256])],
    kept_in: faker.string.uuid(),
    detected_by: [`${faker.string.uuid()} ${faker.system.semver()}`],
    certificate: null,
    guide: buildCryptoGuide(),
    occurrences,
    occurrences_count: occurrences.length,
    ...overrides,
  };
};

/** Everything known about a certificate, which has none of what an algorithm is set to. */
export const buildCryptoCertificateDetail = (
  overrides: Partial<ApiCryptoAssetDetail> = {}
): ApiCryptoAssetDetail =>
  buildCryptoAssetDetail({
    asset_type: 'certificate',
    primitive: '',
    mode: '',
    padding: '',
    curve: '',
    hash: '',
    iterations: null,
    advised_iterations: null,
    output_sizes: [],
    kept_in: '',
    certificate: buildCryptoCertificate(),
    ...overrides,
  });

/** One tool the scan ran, named and versioned apart as the summary sends it. */
export const buildCryptoAssetTool = (
  overrides: Partial<ApiCryptoAssetTool> = {}
): ApiCryptoAssetTool => ({
  name: faker.string.uuid(),
  version: faker.system.semver(),
  purpose: faker.lorem.sentence(),
  ...overrides,
});

/** The summary of a scan that finished, whose total is what its types add up to. */
export const buildCryptoAssetSummary = ({
  by_type,
  ...overrides
}: Partial<Omit<ApiCryptoAssetSummary, 'by_type'>> & {
  by_type?: Partial<ApiCryptoAssetSummary['by_type']>;
} = {}): ApiCryptoAssetSummary => {
  const countByType = {
    algorithm: faker.number.int({ min: 1, max: 20 }),
    certificate: faker.number.int({ min: 1, max: 20 }),
    protocol: faker.number.int({ min: 1, max: 20 }),
    key_material: faker.number.int({ min: 1, max: 20 }),
    ...by_type,
  };

  return {
    total: Object.values(countByType).reduce((sum, count) => sum + count, 0),
    scan_status: 'completed',
    tools: [buildCryptoAssetTool(), buildCryptoAssetTool()],
    notes: [faker.lorem.sentence()],
    unresolved_count: faker.number.int({ min: 2, max: 9 }),
    is_incomplete: false,
    ...overrides,
    by_type: countByType,
  };
};
