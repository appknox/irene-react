import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import { buildSbomVulnerabilityAudit } from '@tests/factories';

import {
  advisoryDisplayId,
  advisoryUrl,
  isGithubAdvisory,
  selectedVulnerabilityIndex,
} from './advisory';

const GHSA = 'GHSA-qv32-7r6p-xhhh';
const CVE = 'CVE-2024-0001';

const SCRIPT = 'javascript:alert("/CVE-2024-0001")';

/** A vulnerability under one id, whose advisory is at one address. */
const vulnerability = (vulnerabilityId: string, sourceUrl = '') => ({ vulnerabilityId, sourceUrl });

/** The same, as found on a component. */
const audit = (vulnerabilityId: string, sourceUrl = '') => {
  const built = buildSbomVulnerabilityAudit();

  return {
    ...built,
    vulnerability: { ...built.vulnerability, vulnerabilityId, sourceUrl },
  };
};

describe('advisoryDisplayId', () => {
  it.each([
    ['a CVE id as it is written', vulnerability('cve-2024-1'), 'cve-2024-1'],
    [
      'the CVE its address names',
      vulnerability(GHSA, 'https://nvd.nist.gov/vuln/detail/cve-2024-0001'),
      CVE,
    ],
    [
      'its own CVE over the one in the address',
      vulnerability(CVE, 'https://example.com/CVE-2020-9999'),
      CVE,
    ],
    ['the id when nothing names a CVE', vulnerability(GHSA, 'https://github.com/advisories'), GHSA],
    ['nothing without an id or an address', vulnerability(''), ''],
  ])('shows %s', (_, shown, id) => {
    expect(advisoryDisplayId(shown)).toBe(id);
  });
});

describe('advisoryUrl', () => {
  const nvd = `https://nvd.nist.gov/vuln/detail/${CVE}`;
  const github = `https://github.com/advisories/${GHSA}`;

  it.each([
    ['the source when its path names a CVE', vulnerability('x', nvd), nvd],
    [
      'the source over http when its path names a GHSA',
      vulnerability('x', `http://example.com/${GHSA}`),
      `http://example.com/${GHSA}`,
    ],
    [
      'the advisory of a GHSA id when the source is general',
      vulnerability(GHSA, 'https://github.com/advisories'),
      github,
    ],
    [
      'the advisory of a CVE id when only the query names it',
      vulnerability(CVE, `https://example.com/search?q=${CVE}`),
      nvd,
    ],
    ['the advisory of a CVE id without a source', vulnerability(CVE), nvd],
    ['the advisory of the id when the source is a script', vulnerability(CVE, SCRIPT), nvd],
    ['nothing for a script', vulnerability('x', SCRIPT), null],
    ['nothing for a relative source', vulnerability('x', `/advisories/${GHSA}`), null],
    ['nothing for a general source', vulnerability('x', faker.internet.url()), null],
    ['nothing for a malformed GHSA', vulnerability('GHSA-qv32-7r6p'), null],
    ['nothing for an id with more after it', vulnerability(`${CVE}/../x`), null],
  ])('is %s', (_, from, url) => {
    expect(advisoryUrl(from)).toBe(url);
  });
});

describe('isGithubAdvisory', () => {
  it.each([
    ['https://github.com/advisories/x', true],
    ['HTTPS://www.github.com/advisories/x', true],
    ['https://github.com.example.com/x', false],
    ['https://nvd.nist.gov/github.com/', false],
  ])('answers for %s', (url, isGithub) => {
    expect(isGithubAdvisory(url)).toBe(isGithub);
  });
});

describe('selectedVulnerabilityIndex', () => {
  const audits = [
    audit('CVE-2020-1111'),
    audit(GHSA, `https://nvd.nist.gov/vuln/detail/${CVE}`),
    audit('CVE-2020-2222'),
  ];

  it.each([
    ['the id', GHSA, 1],
    ['the id in another case, with space around it', ` ${GHSA.toLowerCase()} `, 1],
    ['the CVE its address names', CVE.toLowerCase(), 1],
    ['the first for an id no vulnerability has', 'NOPE-0000', 0],
    ['the first without an id', undefined, 0],
    ['the first for a blank id', '  ', 0],
  ])('matches %s', (_, wanted, index) => {
    expect(selectedVulnerabilityIndex(audits, wanted)).toBe(index);
  });

  it('passes over a vulnerability the server sent without an id or a source', () => {
    const bare = { vulnerability: { vulnerabilityId: null, sourceUrl: null } };

    expect(selectedVulnerabilityIndex([bare, audit(GHSA)], GHSA)).toBe(1);
    expect(advisoryDisplayId(bare.vulnerability)).toBe('');
    expect(advisoryUrl(bare.vulnerability)).toBeNull();
  });

  it('prefers the vulnerability of that id to an earlier one whose source names it', () => {
    const alias = audit(GHSA, `https://nvd.nist.gov/vuln/detail/${CVE}`);

    expect(selectedVulnerabilityIndex([alias, audit(CVE)], CVE)).toBe(1);
    expect(selectedVulnerabilityIndex([alias, audit(CVE)], GHSA)).toBe(0);
  });

  it('takes the first of two vulnerabilities under one id', () => {
    expect(selectedVulnerabilityIndex([audit('A-1'), audit(GHSA), audit(GHSA)], GHSA)).toBe(1);
  });
});
