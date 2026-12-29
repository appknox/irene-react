import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import { RiskOverrideDrawer } from '@/components/analysis-risk/override-edit-drawer';
import { ResetConfirm } from '@/components/analysis-risk/override-edit-drawer/reset-confirm';
import { renderWithProviders } from '@tests/render';
import type { RiskOverrideModel } from '@/components/analysis-risk/override-edit-drawer/types';

/** A finding whose severity is already overridden, which is what opens the details. */
const buildRiskOverrideModel = (overrides: Partial<RiskOverrideModel> = {}): RiskOverrideModel => ({
  vulnerabilityName: 'Insecure storage',
  computedRisk: ENUMS.RISK.LOW,
  isOverridden: true,
  risk: ENUMS.RISK.HIGH,
  overriddenRisk: ENUMS.RISK.LOW,
  overriddenRiskComment: 'Mitigated elsewhere',
  overriddenBy: 'Riya',
  overriddenOn: '2026-01-05T10:00:00Z',
  overrideCriteria: ENUMS.ANALYSIS_OVERRIDE_CRITERIA.ALL_FUTURE_UPLOAD,
  overrideCriteriaOptions: [{ label: 'All future analyses', value: 'future' }],
  ignoreVulnerabilityHelperText: 'The finding is left out of every report.',
  overrideSuccessMessage: 'Severity overridden',
  canEdit: true,

  renderResetConfirm: (props) => (
    <ResetConfirm {...props} title="Reset this override?" successMessage="Override reset" />
  ),

  saveOverride: vi.fn().mockResolvedValue(undefined),
  clearOverride: vi.fn().mockResolvedValue(undefined),
  ...overrides,
});

const openDrawer = (model: RiskOverrideModel) =>
  renderWithProviders(<RiskOverrideDrawer model={model} open onClose={vi.fn()} />);

describe('RiskOverrideDrawer', () => {
  it('opens on the override already held', () => {
    openDrawer(buildRiskOverrideModel());

    expect(document.querySelector('[data-test-override-drawer-overridden-risk]')).toHaveTextContent(
      akMT('low')
    );
  });

  it('opens on the form where nothing is overridden yet', () => {
    openDrawer(buildRiskOverrideModel({ isOverridden: false, overriddenRisk: null }));

    expect(document.querySelector('[data-test-override-drawer-form]')).toBeInTheDocument();
  });

  it('withholds the controls that change the override from an account that may not', () => {
    openDrawer(buildRiskOverrideModel({ canEdit: false }));

    expect(document.querySelector('[data-test-override-drawer-edit-button]')).toBeNull();
    expect(document.querySelector('[data-test-override-drawer-reset-button]')).toBeNull();
  });

  it('clears the override and says so', async () => {
    const model = buildRiskOverrideModel();

    openDrawer(model);

    await userEvent.click(screen.getByRole('button', { name: akMT('resetOverride') }));
    await userEvent.click(screen.getByRole('button', { name: akMT('yes') }));

    await waitFor(() => expect(model.clearOverride).toHaveBeenCalled());

    expect(document.querySelector('[data-test-override-drawer-success="reset"]')).toHaveTextContent(
      'Override reset'
    );
  });

  it('stays on the confirmation when the override cannot be cleared', async () => {
    const model = buildRiskOverrideModel({
      clearOverride: vi.fn().mockRejectedValue(new Error('refused')),
    });

    openDrawer(model);

    await userEvent.click(screen.getByRole('button', { name: akMT('resetOverride') }));
    await userEvent.click(screen.getByRole('button', { name: akMT('yes') }));

    await waitFor(() => expect(model.clearOverride).toHaveBeenCalled());

    expect(document.querySelector('[data-test-override-drawer-reset-confirm]')).toBeInTheDocument();
    expect(document.querySelector('[data-test-override-drawer-success="reset"]')).toBeNull();
  });

  it('returns to the details from the confirmation', async () => {
    openDrawer(buildRiskOverrideModel());

    await userEvent.click(screen.getByRole('button', { name: akMT('resetOverride') }));
    await userEvent.click(screen.getByRole('button', { name: akMT('back') }));

    expect(
      document.querySelector('[data-test-override-drawer-overridden-as-title]')
    ).toBeInTheDocument();
  });
});
