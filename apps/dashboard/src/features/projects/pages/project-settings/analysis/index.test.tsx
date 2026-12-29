import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ProfileEndpoints } from '@irene/api/services/profile/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildInheritedPreference,
  buildOrganization,
  buildOrganizationMe,
  buildProfile,
  buildProject,
  buildReportPreference,
  buildVaNotifEmail,
  buildVulnerability,
  buildVulnerabilityPreference,
} from '@tests/factories';

import { AnalysisSettings } from '@/features/projects/pages/project-settings/analysis';
import { mockAnalysisSettings, mockProject, type SentRequest } from '@tests/project-settings';
import { renderWithProviders } from '@tests/render';
import { server } from '@tests/server';

const PROJECT = buildProject({ id: 77, active_profile_id: 9, is_manual_scan_available: true });

/** Puts an organization in the store, admin and without KnoxIQ unless said otherwise. */
const signedInTo = ({ isAdmin = true, knoxiq = false } = {}) => {
  const organization = buildOrganization();

  organizationStore
    .getState()
    .select(
      { ...organization, ai_features: { ...organization.ai_features, knoxiq } },
      buildOrganizationMe({ is_admin: isAdmin })
    );
};

/** The last write the tab sent, which is what a save asserts on. */
const lastWrite = (sent: SentRequest[]) => sent.at(-1);

const draw = () => renderWithProviders(<AnalysisSettings projectId={String(PROJECT.id)} />);

beforeEach(() => {
  mockProject(PROJECT);
  signedInTo();
});

afterEach(() => {
  vi.restoreAllMocks();
  organizationStore.getState().clear();
});

describe('the KnoxIQ review preference', () => {
  it('is withheld from an organization without KnoxIQ', async () => {
    mockAnalysisSettings();

    draw();

    await screen.findByText(akMT('showUntestedAnalysis'));

    expect(screen.queryByText(akMT('automated'))).not.toBeInTheDocument();
  });

  it('shows the preference the profile holds', async () => {
    signedInTo({ knoxiq: true });
    mockAnalysisSettings({ profile: buildProfile({ knoxiq_automated_trigger: true }) });

    draw();

    await waitFor(() =>
      expect(screen.getByRole('radio', { name: akMT('automated') })).toBeChecked()
    );
  });

  it('saves the preference the reader picks', async () => {
    signedInTo({ knoxiq: true });

    const sent = mockAnalysisSettings({
      profile: buildProfile({ knoxiq_automated_trigger: true }),
    });

    draw();

    await waitFor(() => expect(screen.getByRole('radio', { name: akMT('manual') })).toBeEnabled());
    await userEvent.click(screen.getByRole('radio', { name: akMT('manual') }));

    await waitFor(() => expect(lastWrite(sent)?.body).toEqual({ status: false }));
  });

  it('says so when the preference could not be saved', async () => {
    signedInTo({ knoxiq: true });

    mockAnalysisSettings({ profile: buildProfile({ knoxiq_automated_trigger: true }) });

    draw();

    await waitFor(() => expect(screen.getByRole('radio', { name: akMT('manual') })).toBeEnabled());

    const error = vi.spyOn(akNotify, 'error');

    server.use(
      http.put(`*/${ProfileEndpoints.knoxiqAutomatedTrigger('*')}`, () =>
        HttpResponse.json({ detail: 'The profile is locked' }, { status: 400 })
      )
    );

    await userEvent.click(screen.getByRole('radio', { name: akMT('manual') }));

    await waitFor(() => expect(error).toHaveBeenCalledWith('The profile is locked'));
  });
});

describe('the untested analysis switch', () => {
  it('shows what the project holds', async () => {
    mockProject({ ...PROJECT, show_unknown_analysis: true });
    mockAnalysisSettings();

    draw();

    await waitFor(() =>
      expect(screen.getByRole('switch', { name: /Show untested analysis/i })).toBeChecked()
    );
  });

  it('saves the state the reader sets', async () => {
    const sent = mockAnalysisSettings();

    draw();

    const toggle = await screen.findByRole('switch');

    await waitFor(() => expect(toggle).toBeEnabled());
    await userEvent.click(toggle);

    await waitFor(() => expect(lastWrite(sent)?.body).toEqual({ status: true }));
  });

  it('says so when the state could not be saved', async () => {
    mockAnalysisSettings();

    draw();

    const toggle = await screen.findByRole('switch');

    await waitFor(() => expect(toggle).toBeEnabled());

    const error = vi.spyOn(akNotify, 'error');

    server.use(
      http.put(`*/${ProfileEndpoints.unknownAnalysisStatus('*')}`, () =>
        HttpResponse.json({ detail: 'The profile is locked' }, { status: 400 })
      )
    );

    await userEvent.click(toggle);

    await waitFor(() => expect(error).toHaveBeenCalledWith('The profile is locked'));
  });
});

describe('the regulatory preferences', () => {
  it('draws every regulation the organization answers', async () => {
    mockAnalysisSettings();

    draw();

    for (const label of ['PCI-DSS', 'HIPAA', 'GDPR', 'NIST', 'SAMA', 'DORA', 'EU CRA', 'POPIA']) {
      expect(await screen.findByRole('checkbox', { name: label })).toBeInTheDocument();
    }
  });

  it('sets a regulation on the profile when it is ticked', async () => {
    const sent = mockAnalysisSettings({
      profile: buildProfile({
        report_preference: buildReportPreference({
          show_pcidss: buildInheritedPreference({ value: false, is_inherited: true }),
        }),
      }),
    });

    draw();

    const info = vi.spyOn(akNotify, 'info');

    await userEvent.click(await screen.findByRole('checkbox', { name: akMT('pcidss') }));

    await waitFor(() => expect(lastWrite(sent)?.body).toEqual({ value: true }));
    expect(lastWrite(sent)?.url).toContain('show_pcidss');

    await waitFor(() =>
      expect(info).toHaveBeenCalledWith(`${akMT('pcidss')} ${akMT('preferenceSetTo')} SHOW`)
    );
  });

  it('hands a regulation back to the organization when it is cleared', async () => {
    const sent = mockAnalysisSettings({
      profile: buildProfile({
        report_preference: buildReportPreference({
          show_hipaa: buildInheritedPreference({ value: true, is_inherited: false }),
        }),
      }),
    });

    draw();

    await userEvent.click(await screen.findByRole('button', { name: akMT('resetToDefault') }));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('DELETE'));
    expect(lastWrite(sent)?.url).toContain('show_hipaa');
  });
});

describe('the email notifications', () => {
  it('says so when a regulation could not be set', async () => {
    mockAnalysisSettings({
      profile: buildProfile({
        report_preference: buildReportPreference({
          show_pcidss: buildInheritedPreference({ value: false, is_inherited: true }),
        }),
      }),
    });

    draw();

    await screen.findByRole('checkbox', { name: akMT('pcidss') });

    const error = vi.spyOn(akNotify, 'error');

    server.use(
      http.put(`*/${ProfileEndpoints.showPreference('*', '*')}`, () =>
        HttpResponse.json({ detail: 'The profile is locked' }, { status: 400 })
      )
    );

    await userEvent.click(screen.getByRole('checkbox', { name: akMT('pcidss') }));

    await waitFor(() => expect(error).toHaveBeenCalledWith('The profile is locked'));
  });

  it('says so when a regulation could not be handed back', async () => {
    mockAnalysisSettings({
      profile: buildProfile({
        report_preference: buildReportPreference({
          show_hipaa: buildInheritedPreference({ value: true, is_inherited: false }),
        }),
      }),
    });

    draw();

    await screen.findByRole('button', { name: akMT('resetToDefault') });

    const error = vi.spyOn(akNotify, 'error');

    server.use(
      http.delete(`*/${ProfileEndpoints.showPreference('*', '*')}`, () =>
        HttpResponse.json({ detail: 'The profile is locked' }, { status: 400 })
      )
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('resetToDefault') }));

    await waitFor(() => expect(error).toHaveBeenCalledWith('The profile is locked'));
  });

  it('shows the addresses the profile holds', async () => {
    mockAnalysisSettings({ emails: [buildVaNotifEmail({ email: 'alerts@test.com' })] });

    draw();

    expect(await screen.findByText('alerts@test.com')).toBeInTheDocument();
  });

  it('adds an address', async () => {
    const sent = mockAnalysisSettings();

    draw();

    await userEvent.type(
      await screen.findByLabelText(akMT('emailNotifications')),
      'alerts@test.com'
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('addEmail') }));

    await waitFor(() => expect(lastWrite(sent)?.body).toEqual({ email: 'alerts@test.com' }));
  });

  it('refuses something that is not an address', async () => {
    const error = vi.spyOn(akNotify, 'error');
    const sent = mockAnalysisSettings();

    draw();

    await userEvent.type(
      await screen.findByLabelText(akMT('emailNotifications')),
      'not-an-address'
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('addEmail') }));

    expect(error).toHaveBeenCalledWith('Please enter a valid email address');
    expect(sent).toHaveLength(0);
  });

  it('refuses an address already held', async () => {
    const error = vi.spyOn(akNotify, 'error');

    const sent = mockAnalysisSettings({
      emails: [buildVaNotifEmail({ email: 'alerts@test.com' })],
    });

    draw();

    await screen.findByText('alerts@test.com');

    await userEvent.type(screen.getByLabelText(akMT('emailNotifications')), 'ALERTS@test.com');
    await userEvent.click(screen.getByRole('button', { name: akMT('addEmail') }));

    expect(error).toHaveBeenCalledWith('Email already added.');
    expect(sent).toHaveLength(0);
  });

  it('removes an address', async () => {
    const email = buildVaNotifEmail({ email: 'alerts@test.com' });
    const sent = mockAnalysisSettings({ emails: [email] });

    draw();

    await screen.findByText('alerts@test.com');

    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('DELETE'));
    expect(lastWrite(sent)?.url).toContain(String(email.id));
  });
});

describe('the report preferences', () => {
  it('says so when an address could not be added', async () => {
    mockAnalysisSettings();

    draw();

    await userEvent.type(
      await screen.findByLabelText(akMT('emailNotifications')),
      'alerts@test.com'
    );

    const error = vi.spyOn(akNotify, 'error');

    server.use(
      http.post(`*/${ProfileEndpoints.vaNotifEmails('*')}`, () =>
        HttpResponse.json({ detail: 'The address is refused' }, { status: 400 })
      )
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('addEmail') }));

    await waitFor(() => expect(error).toHaveBeenCalledWith('The address is refused'));
  });

  it('says so when an address could not be removed', async () => {
    mockAnalysisSettings({ emails: [buildVaNotifEmail({ email: 'alerts@test.com' })] });

    draw();

    await screen.findByText('alerts@test.com');

    const error = vi.spyOn(akNotify, 'error');

    server.use(
      http.delete(`*/${ProfileEndpoints.vaNotifEmail('*', '*')}`, () =>
        HttpResponse.json({ detail: 'The address is held' }, { status: 400 })
      )
    );

    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));

    await waitFor(() => expect(error).toHaveBeenCalledWith('The address is held'));
  });

  it('says so when the list of addresses could not be read', async () => {
    mockAnalysisSettings();

    const error = vi.spyOn(akNotify, 'error');

    server.use(
      http.get(
        `*/${ProfileEndpoints.vaNotifEmails('*')}`,
        () => new HttpResponse(null, { status: 500 })
      )
    );

    draw();

    await waitFor(() =>
      expect(error).toHaveBeenCalledWith('Problem while fetching notification emails')
    );
  });

  it('withholds the manual line from a project that cannot be scanned by hand', async () => {
    mockProject({ ...PROJECT, is_manual_scan_available: false });
    mockAnalysisSettings();

    draw();

    await screen.findByRole('checkbox', { name: akMT('dynamicScan') });

    expect(screen.queryByRole('checkbox', { name: akMT('manualScan') })).not.toBeInTheDocument();
  });

  it('withholds the review line from an organization without KnoxIQ', async () => {
    mockAnalysisSettings();

    draw();

    await screen.findByRole('checkbox', { name: akMT('dynamicScan') });

    expect(
      screen.queryByRole('checkbox', { name: akMT('knoxIq.needsReviewAnalyses') })
    ).not.toBeInTheDocument();
  });

  it('sends the whole set when one line is ticked', async () => {
    const sent = mockAnalysisSettings({
      profile: buildProfile({
        report_preference: buildReportPreference({
          show_dynamic_scan: true,
          show_api_scan: false,
          show_manual_scan: false,
          show_needs_review_analyses: false,
        }),
      }),
    });

    draw();

    await userEvent.click(await screen.findByRole('checkbox', { name: akMT('apiScan') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({
        show_dynamic_scan: true,
        show_api_scan: true,
        show_manual_scan: false,
        show_needs_review_analyses: false,
      })
    );
  });
});

describe('the overridden severities', () => {
  const VULNERABILITY = buildVulnerability({ id: 501, name: 'Insecure storage' });

  it('is withheld from an account that does not administer the organization', async () => {
    signedInTo({ isAdmin: false });
    mockAnalysisSettings();

    draw();

    await screen.findByText(akMT('showUntestedAnalysis'));

    expect(screen.queryByText(akMT('vulnerabilityPreferences'))).not.toBeInTheDocument();
  });

  it('names each vulnerability from the catalogue', async () => {
    mockAnalysisSettings({
      catalogue: [VULNERABILITY],
      preferences: [buildVulnerabilityPreference({ id: VULNERABILITY.id, risk: null })],
    });

    draw();

    expect(await screen.findByText('Insecure storage')).toBeInTheDocument();
  });

  it('locks a vulnerability the catalogue has retired', async () => {
    mockAnalysisSettings({
      catalogue: [buildVulnerability({ id: 501, name: 'Old finding', is_active: false })],
      preferences: [buildVulnerabilityPreference({ id: 501, risk: null })],
    });

    draw();

    expect(await screen.findByText(akMT('vulnerabilityDeprecated'))).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: akMT('vulnerabilityDeprecatedReadonly') })
    ).toBeDisabled();
  });

  it('saves a severity and the reason it was set', async () => {
    const sent = mockAnalysisSettings({
      catalogue: [VULNERABILITY],
      preferences: [
        buildVulnerabilityPreference({ id: VULNERABILITY.id, risk: null, comment: null }),
      ],
    });

    draw();

    await screen.findByText('Insecure storage');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('editOverrideVulnerability.overriddenSeverity') })
    );

    await userEvent.click(await screen.findByRole('combobox', { name: '' }));
    await userEvent.click(await screen.findByRole('option', { name: akMT('high') }));

    await userEvent.type(screen.getByRole('textbox'), 'Accepted risk');
    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({
        risk: String(ENUMS.RISK.HIGH),
        comment: 'Accepted risk',
      })
    );
  });

  it('offers no severity until one is picked, where nothing is overridden yet', async () => {
    mockAnalysisSettings({
      catalogue: [VULNERABILITY],
      preferences: [
        buildVulnerabilityPreference({ id: VULNERABILITY.id, risk: null, comment: null }),
      ],
    });

    draw();

    await screen.findByText('Insecure storage');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('editOverrideVulnerability.overriddenSeverity') })
    );

    expect(await screen.findByRole('combobox', { name: '' })).toHaveTextContent(
      akMT('editOverrideVulnerability.selectTheSeverity')
    );

    expect(
      screen.queryByRole('option', { name: akMT('ignoreVulnerability') })
    ).not.toBeInTheDocument();
  });

  it('reads back an override the profile already holds', async () => {
    mockAnalysisSettings({
      catalogue: [VULNERABILITY],
      preferences: [
        buildVulnerabilityPreference({
          id: VULNERABILITY.id,
          risk: ENUMS.RISK.LOW,
          comment: 'Mitigated elsewhere',
          updated_by: 'lead@test.com',
        }),
      ],
    });

    draw();

    await screen.findByText('Insecure storage');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('editOverrideVulnerability.overriddenSeverity') })
    );

    expect(await screen.findByText('Mitigated elsewhere')).toBeInTheDocument();
    expect(screen.getByText('lead@test.com')).toBeInTheDocument();
    expect(screen.getByText(akMT('allFutureAnalyses'))).toBeInTheDocument();
  });

  it('starts the drawer over again after it is closed', async () => {
    mockAnalysisSettings({
      catalogue: [VULNERABILITY],
      preferences: [
        buildVulnerabilityPreference({
          id: VULNERABILITY.id,
          risk: ENUMS.RISK.LOW,
          comment: 'Mitigated elsewhere',
        }),
      ],
    });

    draw();

    await screen.findByText('Insecure storage');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('editOverrideVulnerability.overriddenSeverity') })
    );

    await userEvent.click(await screen.findByRole('button', { name: akMT('edit') }));

    expect(await screen.findByRole('textbox')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: akMT('close') }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await userEvent.click(
      screen.getByRole('button', { name: akMT('editOverrideVulnerability.overriddenSeverity') })
    );

    expect(await screen.findByRole('button', { name: akMT('edit') })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('clears an override once the reset is confirmed', async () => {
    const sent = mockAnalysisSettings({
      catalogue: [VULNERABILITY],
      preferences: [buildVulnerabilityPreference({ id: VULNERABILITY.id, risk: ENUMS.RISK.LOW })],
    });

    draw();

    await screen.findByText('Insecure storage');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('editOverrideVulnerability.overriddenSeverity') })
    );

    await userEvent.click(await screen.findByRole('button', { name: akMT('resetOverride') }));
    await userEvent.click(await screen.findByRole('button', { name: akMT('yes') }));

    await waitFor(() => expect(lastWrite(sent)?.body).toEqual({ risk: '', comment: '' }));
  });

  it('keeps the override when the reset is cancelled', async () => {
    mockAnalysisSettings({
      catalogue: [VULNERABILITY],
      preferences: [
        buildVulnerabilityPreference({
          id: VULNERABILITY.id,
          risk: ENUMS.RISK.LOW,
          updated_by: null,
        }),
      ],
    });

    draw();

    await screen.findByText('Insecure storage');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('editOverrideVulnerability.overriddenSeverity') })
    );

    await userEvent.click(await screen.findByRole('button', { name: akMT('resetOverride') }));
    await userEvent.click(await screen.findByRole('button', { name: akMT('cancel') }));

    expect(await screen.findByRole('button', { name: akMT('resetOverride') })).toBeInTheDocument();
  });

  it('returns to the details from the form it was opened into', async () => {
    mockAnalysisSettings({
      catalogue: [VULNERABILITY],
      preferences: [buildVulnerabilityPreference({ id: VULNERABILITY.id, risk: ENUMS.RISK.LOW })],
    });

    draw();

    await screen.findByText('Insecure storage');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('editOverrideVulnerability.overriddenSeverity') })
    );

    await userEvent.click(await screen.findByRole('button', { name: akMT('edit') }));
    await userEvent.click(await screen.findByRole('button', { name: akMT('back') }));

    expect(await screen.findByRole('button', { name: akMT('resetOverride') })).toBeInTheDocument();
  });

  it('returns to the details once a new severity is saved', async () => {
    const sent = mockAnalysisSettings({
      catalogue: [VULNERABILITY],
      preferences: [
        buildVulnerabilityPreference({
          id: VULNERABILITY.id,
          risk: ENUMS.RISK.LOW,
          comment: 'Mitigated elsewhere',
        }),
      ],
    });

    draw();

    await screen.findByText('Insecure storage');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('editOverrideVulnerability.overriddenSeverity') })
    );

    await userEvent.click(await screen.findByRole('button', { name: akMT('edit') }));
    await userEvent.click(await screen.findByRole('combobox', { name: '' }));
    await userEvent.click(await screen.findByRole('option', { name: akMT('high') }));
    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({
        risk: String(ENUMS.RISK.HIGH),
        comment: 'Mitigated elsewhere',
      })
    );

    expect(await screen.findByRole('button', { name: akMT('resetOverride') })).toBeInTheDocument();
  });

  it('reports a refused override', async () => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');

    mockAnalysisSettings({
      catalogue: [VULNERABILITY],
      preferences: [buildVulnerabilityPreference({ id: VULNERABILITY.id, risk: ENUMS.RISK.LOW })],
    });

    server.use(
      http.put(`*/${ProfileEndpoints.vulnerabilityPreference('*', '*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    draw();

    await screen.findByText('Insecure storage');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('editOverrideVulnerability.overriddenSeverity') })
    );

    await userEvent.click(await screen.findByRole('button', { name: akMT('resetOverride') }));
    await userEvent.click(await screen.findByRole('button', { name: akMT('yes') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('says so in the drawer once an override is cleared', async () => {
    const sent = mockAnalysisSettings({
      catalogue: [VULNERABILITY],
      preferences: [buildVulnerabilityPreference({ id: VULNERABILITY.id, risk: ENUMS.RISK.LOW })],
    });

    draw();

    await screen.findByText('Insecure storage');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('editOverrideVulnerability.overriddenSeverity') })
    );

    await userEvent.click(await screen.findByRole('button', { name: akMT('resetOverride') }));
    await userEvent.click(await screen.findByRole('button', { name: akMT('yes') }));

    expect(
      await screen.findByText(akMT('projectSettings.vulnerabilityPreference.resetSuccessMessage'))
    ).toBeInTheDocument();

    expect(lastWrite(sent)?.body).toEqual({ risk: '', comment: '' });
  });

  it('leaves the name empty for a preference the catalogue does not list', async () => {
    mockAnalysisSettings({
      catalogue: [],
      preferences: [buildVulnerabilityPreference({ id: VULNERABILITY.id, risk: null })],
    });

    draw();

    expect(await screen.findByText(akMT('vulnerabilityPreferences'))).toBeInTheDocument();
    expect(screen.queryByText('Insecure storage')).not.toBeInTheDocument();
  });

  it('marks a deprecated vulnerability and withholds its override', async () => {
    mockAnalysisSettings({
      catalogue: [buildVulnerability({ id: 502, name: 'Weak cipher', is_active: false })],
      preferences: [buildVulnerabilityPreference({ id: 502, risk: ENUMS.RISK.LOW })],
    });

    draw();

    await screen.findByText('Weak cipher');

    expect(screen.getByText(akMT('vulnerabilityDeprecated'))).toBeInTheDocument();

    expect(
      document.querySelector('[data-test-vulnerability-preference-locked="502"]')
    ).toBeTruthy();
  });
});

describe('a regulation the server will not take', () => {
  const pcidssIs = (value: boolean) =>
    mockAnalysisSettings({
      profile: buildProfile({
        report_preference: buildReportPreference({
          show_pcidss: buildInheritedPreference({ value, is_inherited: false }),
        }),
      }),
    });

  it('says the regulation is now hidden when it is unticked', async () => {
    const reported = vi.spyOn(akNotify, 'info').mockReturnValue('');

    pcidssIs(true);

    draw();

    await userEvent.click(await screen.findByRole('checkbox', { name: akMT('pcidss') }));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('PCI-DSS preference set to HIDE'));
  });

  it('reports a refusal that says nothing', async () => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');

    pcidssIs(false);

    draw();

    await screen.findByRole('checkbox', { name: akMT('pcidss') });

    server.use(
      http.put(`*/${ProfileEndpoints.showPreference('*', '*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    await userEvent.click(screen.getByRole('checkbox', { name: akMT('pcidss') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('reports a refused reset that says nothing', async () => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');

    pcidssIs(true);

    draw();

    await screen.findByRole('checkbox', { name: akMT('pcidss') });

    server.use(
      http.delete(`*/${ProfileEndpoints.showPreference('*', '*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    await userEvent.click(screen.getAllByRole('button', { name: akMT('resetToDefault') })[0]);

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith('Failed, please try again'));
  });
});
