/*
  The names, locations and certificate subjects here are read out of the scanned
  app, so whoever built the app chose them. They are rendered as text: never as
  markup, and never as the target of a link.
*/

/** What kind of cryptography an asset is. */
export type ApiCryptoAssetType = 'algorithm' | 'certificate' | 'protocol' | 'key_material';

/** Whose code an asset was found in. */
export type ApiCryptoSource = 'app_code' | 'third_party_sdk' | 'open_source' | 'unknown';

/** How an asset holds up against today's attacks. */
export type ApiCryptoStrength = 'weak' | 'review' | 'secure';

/**
 * How an asset holds up against a large quantum computer.
 *
 * `unknown` on a protocol is a choice the server at the other end makes, when the key
 * exchange is negotiated. On anything else, the scan did not recognise what it found.
 */
export type ApiCryptoQuantumStatus = 'safe' | 'vulnerable' | 'not_applicable' | 'unknown';

/**
 * How the cryptography scan of a file ended.
 *
 * `failed` carries counts of zero, which say nothing about the file. `not_scanned` is a
 * file the scan never ran on, which is every file while the feature is off.
 */
export type ApiCryptoScanStatus = 'completed' | 'failed' | 'not_scanned';

/**
 * One piece of cryptography found in an app, as the list holds it.
 *
 * `sources` always names at least one, the app's own code first. `quantum_level` is the
 * NIST security level from 0 to 5, and null where it does not apply or is not known.
 */
export interface ApiCryptoAsset {
  id: number;
  name: string;
  asset_type: ApiCryptoAssetType;
  sources: ApiCryptoSource[];
  strength: ApiCryptoStrength;
  quantum_status: ApiCryptoQuantumStatus;
  quantum_level: number | null;
}

/**
 * The certificate behind an asset of that type, and what its key and signature are made with.
 *
 * `role` is what the app has it for, such as `app signing` or `bundled`.
 */
export interface ApiCryptoCertificate {
  role: string;
  subject: string;
  issuer: string;
  not_valid_before: string;
  not_valid_after: string;
  key_type: string;
  signature_hash: string;
}

/**
 * One place an asset was found, and what gave it away.
 *
 * `component` is empty where the code could not be matched to one, and `package` where the
 * component has no package URL. `call` is the function called there and `code` that call with
 * the values the scan could read; both are empty where the asset is not in code. `offset` is
 * the address of the call on iOS, and where it is in its method on Android.
 */
export interface ApiCryptoAssetOccurrence {
  location: string;
  component: string;
  package: string;
  source: string;
  how: string;
  call: string;
  code: string;
  offset: number | null;
}

/** A public document to read more in. The server chooses it, so its address is safe to link. */
export interface ApiCryptoReference {
  title: string;
  url: string;
}

/** A text to send to whoever makes one library. `owner` is empty where that is not known. */
export interface ApiCryptoVendorRequest {
  owner: string;
  text: string;
}

/**
 * What an asset is, why it is rated as it is and what to do about it, in the reader's language.
 *
 * Where there is nothing to fix, `requests` and `confirm` are empty and `steps` has what a scan
 * cannot check. `requests` is empty for the app's own code too.
 */
export interface ApiCryptoGuide {
  title: string;
  overview: string;
  reason: string;
  intro: string;
  steps: string[];
  requests: ApiCryptoVendorRequest[];
  confirm: string;
  references: ApiCryptoReference[];
  quantum: {
    explanation: string;
    advice: string;
    references: ApiCryptoReference[];
  };
}

/**
 * Everything known about one asset.
 *
 * A text field that does not apply is empty, and a number that does not apply is null. Each
 * entry of `detected_by` is a tool's name and version together. `occurrences` stops at 200;
 * `occurrences_count` is how many there really are. Sizes are in bits.
 *
 * `guide` is null for a result from before the ratings had rules, and for a rule that is newer
 * than the server's texts. `reason` and `recommendation` are the scanner's own words, in English, and are there for every result.
 */
export interface ApiCryptoAssetDetail extends ApiCryptoAsset {
  primitive: string;
  rule: string;
  rule_title: string;
  reason: string;
  recommendation: string;
  key_size: number | null;
  mode: string;
  padding: string;
  curve: string;
  hash: string;
  iterations: number | null;
  advised_iterations: number | null;
  output_sizes: number[];
  kept_in: string;
  detected_by: string[];
  certificate: ApiCryptoCertificate | null;
  guide: ApiCryptoGuide | null;
  occurrences: ApiCryptoAssetOccurrence[];
  occurrences_count: number;
}

/** A tool the scan ran, and what it was run for. */
export interface ApiCryptoAssetTool {
  name: string;
  version: string;
  purpose: string;
}

/**
 * What the cryptography scan of one file came to.
 *
 * `notes` states what the scan could not look at, and `unresolved_count` how many calls
 * choose their algorithm while the app is running. `is_incomplete` is set when code of the app
 * itself could not be read, so it may hold more than was found.
 */
export interface ApiCryptoAssetSummary {
  total: number;
  by_type: Record<ApiCryptoAssetType, number>;
  scan_status: ApiCryptoScanStatus;
  tools: ApiCryptoAssetTool[];
  notes: string[];
  unresolved_count: number;
  is_incomplete: boolean;
}

/**
 * What the list endpoint accepts.
 *
 * `q` matches an asset's name, the components it is in and its locations. A filter that is
 * not set is left out rather than sent empty. The order is the server's: weakest first.
 */
export interface ApiCryptoAssetListRequest {
  limit: number;
  offset: number;
  q?: string;
  asset_type?: ApiCryptoAssetType;
  source?: ApiCryptoSource;
  strength?: ApiCryptoStrength;
}
