import { isWebUrl } from './web-url';

/** What an advisory is worked out from; the server may leave either out. */
interface Advised {
  vulnerabilityId?: string | null;
  sourceUrl?: string | null;
}

const GHSA_ID = /^GHSA(-[0-9a-z]{4}){3}$/i;
const CVE_ID = /^CVE-\d{4}-\d{4,}$/i;

/** The CVE an address names, in capitals. */
const cveOf = (url?: string | null) => /CVE-\d{4}-\d{4,}/i.exec(url ?? '')?.[0].toUpperCase();

/**
 * The id a vulnerability is shown under: its own when that is a CVE, else the
 * CVE its source address names, else its own.
 *
 * @param vulnerability - The vulnerability.
 */
export function advisoryDisplayId({ vulnerabilityId, sourceUrl }: Advised): string {
  const id = vulnerabilityId ?? '';

  return /^CVE-/i.test(id) ? id : (cveOf(sourceUrl) ?? id);
}

/**
 * Where a vulnerability's advisory is.
 *
 * The source address is used only when it is a web one whose path names an
 * advisory, since some sources send the address of the whole database. Otherwise
 * the address is built from an id that is a well-formed GHSA or CVE.
 *
 * @param vulnerability - The vulnerability.
 * @returns The address, or `null` when there is none that can be linked.
 */
export function advisoryUrl({ vulnerabilityId, sourceUrl }: Advised): string | null {
  if (sourceUrl && isWebUrl(sourceUrl) && /(GHSA-|CVE-)/i.test(new URL(sourceUrl).pathname)) {
    return sourceUrl;
  }

  const id = vulnerabilityId ?? '';

  if (GHSA_ID.test(id)) {
    return `https://github.com/advisories/${id}`;
  }

  return CVE_ID.test(id) ? `https://nvd.nist.gov/vuln/detail/${id}` : null;
}

/** Whether an advisory is one of GitHub's, which the link's tooltip says. */
export const isGithubAdvisory = (url: string) => /^https?:\/\/(www\.)?github\.com\//i.test(url);

/**
 * Which vulnerability an address asks for, by its id or else by the CVE its
 * source address names, whatever the case.
 *
 * An id is looked for in the whole list first: a GHSA whose source names a CVE
 * would otherwise stand in front of that CVE's own entry.
 *
 * @param audits - The vulnerabilities of the component.
 * @param wanted - The id in the address.
 * @returns Its place; the first when none is asked for or none matches.
 */
export function selectedVulnerabilityIndex(
  audits: { vulnerability: Advised }[],
  wanted: string | undefined
): number {
  const id = wanted?.trim().toLowerCase();

  if (!id) {
    return 0;
  }

  const byId = audits.findIndex(
    ({ vulnerability }) => vulnerability.vulnerabilityId?.toLowerCase() === id
  );

  if (byId !== -1) {
    return byId;
  }

  const bySource = audits.findIndex(
    ({ vulnerability }) => cveOf(vulnerability.sourceUrl)?.toLowerCase() === id
  );

  return Math.max(bySource, 0);
}
