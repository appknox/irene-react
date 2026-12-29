import { formatDateTime, getUTCDateString } from '@irene/translations/date-time';
import { akMT, getIntl } from '@irene/translations/intl';
import type { ApiCryptoAssetDetail } from '@irene/api/services/sbom';

const BITS_IN_A_BYTE = 8;

/* What CycloneDX calls something it has no name for, which tells a reader nothing. */
const NAMELESS = new Set(['', 'other', 'unknown']);

const PRIMITIVE_LABELS = {
  ae: 'sbomModule.cbom.details.primitives.authenticatedEncryption',
  'block-cipher': 'sbomModule.cbom.details.primitives.blockCipher',
  'stream-cipher': 'sbomModule.cbom.details.primitives.streamCipher',
  hash: 'sbomModule.cbom.details.primitives.hash',
  mac: 'sbomModule.cbom.details.primitives.mac',
  kdf: 'sbomModule.cbom.details.primitives.keyDerivation',
  kem: 'sbomModule.cbom.details.primitives.keyEncapsulation',
  'key-agree': 'sbomModule.cbom.details.primitives.keyAgreement',
  pke: 'sbomModule.cbom.details.primitives.publicKeyEncryption',
  signature: 'sbomModule.cbom.details.primitives.signature',
  drbg: 'sbomModule.cbom.details.primitives.randomNumbers',
} as const;

/** Whether this app has wording for what CycloneDX calls a kind of algorithm. */
const hasLabel = (primitive: string): primitive is keyof typeof PRIMITIVE_LABELS =>
  Object.hasOwn(PRIMITIVE_LABELS, primitive);

/** What kind of algorithm it is, in the active language, or as it was sent where there is no wording. */
export function primitiveLabel(primitive: string): string {
  if (NAMELESS.has(primitive)) {
    return '';
  }

  return hasLabel(primitive) ? akMT(PRIMITIVE_LABELS[primitive]) : primitive;
}

/** The mode of a block cipher as it is usually written, such as GCM. */
export const modeLabel = (mode: string) => (NAMELESS.has(mode) ? '' : mode.toUpperCase());

/** The padding as it is usually written, such as PKCS7. `raw` stands for there being none. */
export const paddingLabel = (padding: string) =>
  padding === 'raw' ? akMT('sbomModule.cbom.details.noPadding') : modeLabel(padding);

/** The name of an elliptic curve, without the body that published it: `secg/secp256r1`. */
export const curveLabel = (curve: string) => curve.slice(curve.lastIndexOf('/') + 1);

/** A number as the active language writes it, or null where there is none. */
export const numberLabel = (value: number | null) =>
  value === null ? null : getIntl().formatNumber(value);

/** A size in bits, or null where there is none. */
export const bitsLabel = (bits: number | null) =>
  bits === null ? null : akMT('sbomModule.cbom.details.keySizeInBits', { bits });

/** A size given in bits, as bytes where it is whole ones. */
const bytesLabel = (bits: number) =>
  bits % BITS_IN_A_BYTE === 0
    ? akMT('sbomModule.cbom.details.outputLengthInBytes', { bytes: bits / BITS_IN_A_BYTE })
    : bitsLabel(bits);

/** Every length of key an algorithm gives, on one line. */
export const outputLabel = (sizes: readonly number[]) => sizes.map(bytesLabel).join(', ');

/**
 * The day a certificate names, in the active language.
 *
 * It states its dates in UTC, so the day is read there: a reader's own zone can shift it to the
 * day before or after. What the app wrote is not always a date, and is then worth more as it was
 * written than blank.
 */
export const dayLabel = (date: string) =>
  formatDateTime(getUTCDateString(date), 'mediumDate') || date;

/** How an asset was found, with the tools that found it. */
export const detectedByLabel = (tools: ApiCryptoAssetDetail['detected_by']) =>
  tools.length === 0
    ? akMT('sbomModule.cbom.details.staticAnalysis')
    : akMT('sbomModule.cbom.details.staticAnalysisWith', { tools: tools.join(', ') });
