import { faker } from '@faker-js/faker';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  ASSESSMENT_STATUS_DISPLAY,
  type AssessmentPolicyRow,
} from '@/features/store-release-readiness/utils/assessment';

import { AssessmentStatusCell } from '@/features/store-release-readiness/components/assessment-status-cell';
import { renderWithProviders } from '@tests/render';

/** A check with these values, the rest generated. */
const buildRow = (overrides: Partial<AssessmentPolicyRow> = {}): AssessmentPolicyRow => ({
  id: String(faker.number.int({ min: 1, max: 9999 })),
  categoryLabel: faker.lorem.word(),
  titleLabel: faker.lorem.words(3),
  status: 'failed',
  severity: faker.helpers.arrayElement(ENUMS.STORE_RELEASE_FINDING_SEVERITY.BASE_VALUES),
  isOverridden: false,
  ...overrides,
});

/** Whether any element carries a `data-test-*` attribute. */
const exists = (name: string) => document.querySelector(`[data-test-${name}]`) !== null;

describe('AssessmentStatusCell', () => {
  it('marks a failed blocker with the blocker chip', () => {
    renderWithProviders(
      <AssessmentStatusCell
        row={buildRow({ severity: ENUMS.STORE_RELEASE_FINDING_SEVERITY.BLOCKER })}
      />
    );

    expect(screen.getByText(akMT('storeReleaseReadiness.summaryBlocker'))).toBeInTheDocument();
    expect(screen.getByText(akMT('failed'))).toBeInTheDocument();
  });

  it.each([
    ['blocker', ENUMS.STORE_RELEASE_FINDING_SEVERITY.BLOCKER],
    ['warning', ENUMS.STORE_RELEASE_FINDING_SEVERITY.WARNING],
  ] as const)('draws the %s chip in the failed red rather than the error red', (kind, severity) => {
    renderWithProviders(<AssessmentStatusCell row={buildRow({ severity })} />);

    const display = ASSESSMENT_STATUS_DISPLAY[kind];
    const chip = document.querySelector('[data-test-store-release-readiness-assessment-severity]');
    const label = screen.getByText(akMT(display.labelKey));

    expect(display.chipColour).not.toBe(display.colour);
    expect(label).toHaveClass(display.chipColour);
    expect(chip?.querySelector('svg')).toHaveClass(display.chipColour, 'size-3.25');
  });

  it('leaves the severity chip off a failed check with no rating', () => {
    renderWithProviders(<AssessmentStatusCell row={buildRow({ severity: undefined })} />);

    expect(exists('store-release-readiness-assessment-severity')).toBe(false);
  });

  it('leaves the severity chip off a check that did not fail', () => {
    renderWithProviders(
      <AssessmentStatusCell
        row={buildRow({
          status: 'untested',
          severity: ENUMS.STORE_RELEASE_FINDING_SEVERITY.BLOCKER,
        })}
      />
    );

    expect(exists('store-release-readiness-assessment-severity')).toBe(false);
    expect(screen.getByText(akMT('untested'))).toBeInTheDocument();
  });

  it('marks a check overridden to pass with the edit icon', () => {
    renderWithProviders(
      <AssessmentStatusCell row={buildRow({ status: 'passed', isOverridden: true })} />
    );

    expect(exists('store-release-readiness-assessment-status-overridden-edit-icon')).toBe(true);
    expect(exists('store-release-readiness-assessment-status-failed-to-pass-icon')).toBe(false);
    expect(screen.queryByText(akMT('failed'))).not.toBeInTheDocument();
  });

  it('spells out failed turned passed when the edit icon is off', () => {
    renderWithProviders(
      <AssessmentStatusCell
        row={buildRow({ status: 'passed', isOverridden: true })}
        showOverriddenEditIcon={false}
      />
    );

    expect(screen.getByText(akMT('failed'))).toBeInTheDocument();
    expect(screen.getByText(akMT('passed'))).toBeInTheDocument();
    expect(exists('store-release-readiness-assessment-status-failed-to-pass-icon')).toBe(true);
    expect(exists('store-release-readiness-assessment-status-overridden-edit-icon')).toBe(false);
  });

  it('shows a plain pass for a check that was not overridden', () => {
    renderWithProviders(<AssessmentStatusCell row={buildRow({ status: 'passed' })} />);

    expect(screen.getByText(akMT('passed'))).toBeInTheDocument();
    expect(exists('store-release-readiness-assessment-status-overridden-edit-icon')).toBe(false);
  });
});
