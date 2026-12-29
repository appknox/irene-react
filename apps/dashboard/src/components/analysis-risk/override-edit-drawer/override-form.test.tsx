import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import { OverrideForm } from '@/components/analysis-risk/override-edit-drawer/override-form';
import { renderWithProviders } from '@tests/render';
import type { RiskOverrideModel } from '@/components/analysis-risk/override-edit-drawer/types';

/** A finding offered more than one rule to override under, which a file analysis is. */
const buildRiskOverrideModel = (overrides: Partial<RiskOverrideModel> = {}): RiskOverrideModel => ({
  vulnerabilityName: 'Insecure storage',
  computedRisk: ENUMS.RISK.HIGH,
  isOverridden: false,
  risk: ENUMS.RISK.HIGH,
  overriddenRisk: null,
  overriddenRiskComment: null,
  overriddenBy: null,
  overriddenOn: null,
  overrideCriteria: null,
  overrideCriteriaOptions: [
    { label: 'This analysis only', value: 'current' },
    { label: 'All future analyses', value: 'future' },
  ],
  ignoreVulnerabilityHelperText: 'The finding is left out of every report.',
  overrideSuccessMessage: 'Severity overridden',
  renderResetConfirm: () => null,
  canEdit: true,
  saveOverride: vi.fn().mockResolvedValue(undefined),
  clearOverride: vi.fn().mockResolvedValue(undefined),
  ...overrides,
});

describe('OverrideForm', () => {
  it('offers every rule the finding may be overridden under', async () => {
    renderWithProviders(
      <OverrideForm model={buildRiskOverrideModel()} onCancel={vi.fn()} onSaved={vi.fn()} />
    );

    await userEvent.click(
      document.querySelector('[data-test-override-drawer-criteria-select]') as HTMLElement
    );

    expect(await screen.findByRole('option', { name: 'This analysis only' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'All future analyses' })).toBeInTheDocument();
  });

  it('starts on the rule the override is already held under', () => {
    renderWithProviders(
      <OverrideForm
        model={buildRiskOverrideModel({ overrideCriteria: 'future' })}
        onCancel={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(document.querySelector('[data-test-override-drawer-criteria-select]')).toHaveTextContent(
      'All future analyses'
    );
  });

  it('leaves out what ignoring does until a severity is picked', () => {
    renderWithProviders(
      <OverrideForm model={buildRiskOverrideModel()} onCancel={vi.fn()} onSaved={vi.fn()} />
    );

    expect(document.querySelector('[data-test-override-drawer-ignore-helper]')).toBeNull();
  });

  it('says what ignoring the vulnerability does', async () => {
    renderWithProviders(
      <OverrideForm model={buildRiskOverrideModel()} onCancel={vi.fn()} onSaved={vi.fn()} />
    );

    await userEvent.click(
      document.querySelector('[data-test-override-drawer-risk-select]') as HTMLElement
    );

    await userEvent.click(await screen.findByRole('option', { name: akMT('ignoreVulnerability') }));

    expect(document.querySelector('[data-test-override-drawer-ignore-helper]')).toHaveTextContent(
      'The finding is left out of every report.'
    );
  });

  it('saves the severity, the reason and the rule chosen', async () => {
    const model = buildRiskOverrideModel({ overrideCriteria: 'future' });
    const onSaved = vi.fn();

    renderWithProviders(<OverrideForm model={model} onCancel={vi.fn()} onSaved={onSaved} />);

    await userEvent.click(
      document.querySelector('[data-test-override-drawer-risk-select]') as HTMLElement
    );

    await userEvent.click(await screen.findByRole('option', { name: akMT('low') }));
    await userEvent.type(screen.getByRole('textbox'), 'Mitigated elsewhere');
    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(model.saveOverride).toHaveBeenCalledWith(
        ENUMS.RISK.LOW,
        'Mitigated elsewhere',
        'future'
      )
    );

    expect(onSaved).toHaveBeenCalled();
  });

  it('leaves the form alone when it is cancelled', async () => {
    const onCancel = vi.fn();
    const model = buildRiskOverrideModel();

    renderWithProviders(<OverrideForm model={model} onCancel={onCancel} onSaved={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: akMT('cancel') }));

    expect(onCancel).toHaveBeenCalled();
    expect(model.saveOverride).not.toHaveBeenCalled();
  });
});
