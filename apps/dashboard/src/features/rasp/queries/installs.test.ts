import { describe, expect, it } from 'vitest';

import {
  raspHealthOptions,
  raspInstallCountOptions,
  raspInstallRiskOptions,
  raspInstallsKeys,
  raspInstallsPageOptions,
  raspQuarantineRowsOptions,
  raspQuarantineSummaryOptions,
  raspTenantReadinessOptions,
} from './installs';

describe('the Installs section queries', () => {
  it.each([
    ['a page of installs', (id: string) => raspInstallsPageOptions(id, '', 0)],
    ['a state count', (id: string) => raspInstallCountOptions(id, 'revoked')],
    ['the risk scores', raspInstallRiskOptions],
    ['the quarantine summary', raspQuarantineSummaryOptions],
    ['the refusals', raspQuarantineRowsOptions],
    ['the health figures', raspHealthOptions],
    ['the readiness', raspTenantReadinessOptions],
  ])('waits on the organization before reading %s', (_, options) => {
    expect(options('').enabled).toBe(false);
    expect(options('1').enabled).toBe(true);
  });

  it("keys every installs read beneath the organization's installs, for one refresh to reach them", () => {
    const root = raspInstallsKeys.installs('1');

    expect(raspInstallsPageOptions('1', 'revoked', 200).queryKey.slice(0, root.length)).toEqual(
      root
    );

    expect(raspInstallRiskOptions('1').queryKey.slice(0, root.length)).toEqual(root);
  });
});
