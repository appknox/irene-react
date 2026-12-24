const WEB_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * Whether a value is an absolute `http:` or `https:` address, as the browser
 * would parse it. Anything a scanned app supplies is checked with this before it
 * is made a link.
 *
 * @param value - The text to check.
 */
export function isWebUrl(value: string): boolean {
  return URL.canParse(value) && WEB_PROTOCOLS.has(new URL(value).protocol);
}
