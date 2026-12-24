/**
 * The vulnerability an address of a component's insights opens at.
 *
 * Kept exactly as the address holds it, quotes included: the React router quotes an id that reads
 * as JSON, such as `"1234"`, and a link irene writes has to carry the quotes for React to read the
 * same text. Of a repeated one the last counts, as in Ember's own router.
 *
 * @param search - The address's query string.
 * @returns The vulnerability, or null where the address names none.
 */
export function insightsVulnFromAddress(search: string): string | null {
  return new URLSearchParams(search).getAll('vuln').at(-1) || null;
}
