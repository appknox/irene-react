import type { ApiCryptoAssetOccurrence } from '@irene/api/services/sbom';
import { sourceLabel } from '@/features/sbom/pages/cbom/labels';

const HEXADECIMAL = 16;

/**
 * What to call the library a place is in.
 *
 * The app's own code is in no library: it is empty, or named after the app itself. Other code
 * without a name is called by whose it is, so that it does not pass for the app's own.
 */
function libraryOf(place: ApiCryptoAssetOccurrence, packageName: string): string {
  if (place.source === 'app_code' && ['', packageName].includes(place.component)) {
    return '';
  }

  return place.package || place.component || sourceLabel(place.source);
}

/**
 * The libraries an asset was found in, each once and in the order of its places.
 *
 * @param places - Where the asset was found.
 * @param packageName - What the app itself is called.
 * @returns Their names, an empty one standing for the app's own code.
 */
export const librariesOf = (places: readonly ApiCryptoAssetOccurrence[], packageName: string) => [
  ...new Set(places.map((place) => libraryOf(place, packageName))),
];

/** Where a place is, what is called there and at which address, as far as each is known. */
export function placeLabel({ location, call, offset }: ApiCryptoAssetOccurrence): string {
  const target = call === '' ? '' : `: ${call}`;
  const address = offset === null ? '' : ` @0x${offset.toString(HEXADECIMAL)}`;

  return `${location}${target}${address}`;
}

/** A call as the scan could read it, and how many places have it. */
export interface CodeExtract {
  code: string;
  count: number;
}

/** Every different call among these places, in their order. A place outside code has none. */
export function codeExtractsOf(places: readonly ApiCryptoAssetOccurrence[]): CodeExtract[] {
  const counts = new Map<string, number>();

  for (const { code } of places) {
    if (code !== '') {
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }
  }

  return [...counts].map(([code, count]) => ({ code, count }));
}
