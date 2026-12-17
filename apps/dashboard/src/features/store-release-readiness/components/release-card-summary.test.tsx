import { faker } from '@faker-js/faker';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { ReleaseCardSummary } from '@/features/store-release-readiness/components/release-card-summary';
import { renderWithProviders } from '@tests/render';

/** The one element carrying a `data-test-*` attribute, or nothing. */
const element = (name: string) => document.querySelector(`[data-test-${name}]`);

/** A settled scan's counts, each drawn at random. */
const counts = () => ({
  failed: faker.number.int({ min: 1, max: 20 }),
  blocker: faker.number.int({ min: 0, max: 10 }),
  warning: faker.number.int({ min: 0, max: 10 }),
  passed: faker.number.int({ min: 1, max: 40 }),
  untested: faker.number.int({ min: 0, max: 10 }),
  overridden: 0,
  total: faker.number.int({ min: 1, max: 60 }),
  isLoading: false,
  countsLoading: false,
});

describe('ReleaseCardSummary', () => {
  it('heads the breakdown with how many checks the scan ran', () => {
    const scan = counts();

    renderWithProviders(<ReleaseCardSummary {...scan} />);

    expect(
      screen.getByRole('heading', { name: akMT('storeReleaseReadiness.summaryScanHeading') })
    ).toBeInTheDocument();

    expect(element('store-release-readiness-summary-checks-count')).toHaveTextContent(
      akMT('storeReleaseReadiness.summaryChecksCount', { count: scan.total })
    );
  });

  it('shows the failed and passed counts beside the bar', () => {
    const scan = counts();

    renderWithProviders(<ReleaseCardSummary {...scan} />);

    expect(element('store-release-readiness-summary-failed-row')).toHaveTextContent(
      `${akMT('failed')}${scan.failed}`
    );

    expect(element('store-release-readiness-summary-passed-row')).toHaveTextContent(
      `${akMT('passed')}${scan.passed}`
    );
  });

  it('lists blockers, warnings and untested as their own rows', () => {
    const scan = counts();

    renderWithProviders(<ReleaseCardSummary {...scan} />);

    expect(element('store-release-readiness-summary-blocker-row')).toHaveTextContent(
      `${akMT('storeReleaseReadiness.summaryBlockers')}${scan.blocker}`
    );

    expect(element('store-release-readiness-summary-warning-row')).toHaveTextContent(
      `${akMT('storeReleaseReadiness.summaryWarnings')}${scan.warning}`
    );

    expect(element('store-release-readiness-summary-untested-row')).toHaveTextContent(
      `${akMT('untested')}${scan.untested}`
    );
  });

  it('leaves the total out while the scan is still running', () => {
    renderWithProviders(<ReleaseCardSummary {...counts()} isLoading countsLoading />);

    expect(element('store-release-readiness-summary-checks-count')).toBeNull();
    expect(element('store-release-readiness-summary-passed-loader')).toBeInTheDocument();
    expect(element('store-release-readiness-summary-untested-loader')).toBeInTheDocument();
  });

  it('marks the passed count when checks were overridden to pass', () => {
    renderWithProviders(
      <ReleaseCardSummary {...counts()} overridden={faker.number.int({ min: 1, max: 5 })} />
    );

    expect(element('store-release-readiness-summary-passed-override-icon')).toBeInTheDocument();
  });
});
