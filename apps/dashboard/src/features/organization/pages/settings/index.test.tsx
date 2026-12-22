import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';

import {
  buildOrganization,
  buildOrganizationCleanupPreference,
  buildOrganizationMe,
  buildOrganizationPreference,
  buildOrganizationSso,
  buildSession,
} from '@tests/factories';

import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { OrganizationSettingsPage } from './index';

const SETTINGS_ADDRESS = '/dashboard/organization/settings';
const ORGANIZATION_ID = 42;

/** The marker each section of the tab carries. */
const sectionFor = (name: string) => document.querySelector(`[data-test-${name}]`);

/** A page of nothing, which is what a section with no rows reads. */
const emptyPage = () => ({ count: 0, next: null, previous: null, results: [] });

/** Opens the tab and waits for the router to draw it. */
const openSettings = async () => {
  const rendered = renderAtAddress(<OrganizationSettingsPage />, SETTINGS_ADDRESS);

  await waitFor(() => expect(sectionFor('org-settings')).not.toBeNull());

  return rendered;
};

/** Waits for a section that only appears once it has read its own answer. */
const waitForSection = (name: string) => waitFor(() => expect(sectionFor(name)).not.toBeNull());

/**
 * Puts the account in an organization of the given shape.
 *
 * @param options.isOwner - Whether the account owns the organization.
 * @param options.sso - Whether the organization has single sign-on.
 * @param options.cyod - Whether it may register devices of its own.
 * @param options.registrationEnabled - Whether registration is switched on.
 */
const inOrganizationWith = ({
  isOwner = false,
  sso = false,
  cyod = false,
  registrationEnabled = false,
} = {}) => {
  const organization = buildOrganization({
    id: ORGANIZATION_ID,
    cyod_registration_enabled: registrationEnabled,
  });

  organization.features = { ...organization.features, sso, cyod };

  organizationStore.getState().select(organization, buildOrganizationMe({ is_owner: isOwner }));
};

/* Every section reads something of its own; none of it is what this page decides. */
const answerEverySection = () =>
  server.use(
    http.get(`*/${OrganizationEndpoints.detail('*')}`, () =>
      HttpResponse.json(buildOrganization({ id: ORGANIZATION_ID }))
    ),

    http.get(`*/${OrganizationEndpoints.preference('*')}`, () =>
      HttpResponse.json(buildOrganizationPreference())
    ),

    http.get(`*/${OrganizationEndpoints.cleanupPreference('*')}`, () =>
      HttpResponse.json(buildOrganizationCleanupPreference())
    ),

    http.get(`*/${OrganizationEndpoints.sso('*')}`, () =>
      HttpResponse.json(buildOrganizationSso())
    ),

    http.get(`*/${OrganizationEndpoints.emailDomains('*')}`, () => HttpResponse.json(emptyPage())),

    http.get(`*/${OrganizationEndpoints.registeredDevices('*')}`, () =>
      HttpResponse.json(emptyPage())
    ),

    http.get(`*/${OrganizationEndpoints.signingCertificates('*')}`, () =>
      HttpResponse.json(emptyPage())
    ),

    http.get(`*/${OrganizationEndpoints.archives('*')}`, () => HttpResponse.json(emptyPage())),

    http.get(`*/${OrganizationEndpoints.cleanups('*')}`, () => HttpResponse.json(emptyPage())),

    /* Anything a section reads that this page does not decide on. */
    http.get('*/api/*', () => HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND }))
  );

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession());
  answerEverySection();
});

describe('which sections the organization settings tab draws', () => {
  it('draws the tab itself', async () => {
    inOrganizationWith();

    await openSettings();

    expect(sectionFor('org-settings')).not.toBeNull();
  });

  /* The first three are an owner's alone, exactly as irene's template decides it. */
  it('keeps the owner-only sections from a member', async () => {
    inOrganizationWith({ isOwner: false });

    await openSettings();

    expect(sectionFor('org-edit-analysis')).toBeNull();
    expect(sectionFor('org-regulatory')).toBeNull();
    expect(sectionFor('org-mfa')).toBeNull();
  });

  it('draws them for an owner', async () => {
    inOrganizationWith({ isOwner: true });

    await openSettings();

    await waitForSection('org-edit-analysis');

    expect(sectionFor('org-mfa')).not.toBeNull();
  });

  it('draws single sign-on only where the organization has the feature', async () => {
    inOrganizationWith({ isOwner: true, sso: false });

    const { unmount } = await openSettings();

    expect(sectionFor('org-sso')).toBeNull();

    unmount();
    inOrganizationWith({ isOwner: true, sso: true });

    await openSettings();

    expect(sectionFor('org-sso')).not.toBeNull();
  });

  /* Read by everyone, which is why they are outside the owner's own sections. */
  it('draws the email domains for a member too', async () => {
    inOrganizationWith({ isOwner: false });

    await openSettings();

    expect(sectionFor('org-email-domains')).not.toBeNull();
  });

  it('draws the device registration only for an owner whose organization allows devices', async () => {
    inOrganizationWith({ isOwner: true, cyod: false });

    const { unmount } = await openSettings();

    expect(sectionFor('org-device-registration')).toBeNull();

    unmount();
    inOrganizationWith({ isOwner: true, cyod: true });

    await openSettings();

    expect(sectionFor('org-device-registration')).not.toBeNull();
  });

  /* The certificate is only of use once devices may be registered against it. */
  it('holds the signing certificate back until registration is switched on', async () => {
    inOrganizationWith({ isOwner: true, cyod: true, registrationEnabled: false });

    const { unmount } = await openSettings();

    const withoutRegistration = document.querySelectorAll(
      '[data-test-org-settings] > section'
    ).length;

    unmount();
    inOrganizationWith({ isOwner: true, cyod: true, registrationEnabled: true });

    await openSettings();

    expect(document.querySelectorAll('[data-test-org-settings] > section')).toHaveLength(
      withoutRegistration + 1
    );
  });

  it('draws the archive and the cleanup for everyone', async () => {
    inOrganizationWith({ isOwner: false });

    await openSettings();

    await waitForSection('org-archive');

    expect(sectionFor('org-file-cleanup')).not.toBeNull();
  });

  /* Every section but the last is followed by a rule, which is how irene sets them apart. */
  it('rules off every section but the last', async () => {
    inOrganizationWith({ isOwner: false });

    await openSettings();

    await waitForSection('org-archive');

    const tab = document.querySelector('[data-test-org-settings]') as HTMLElement;
    const drawn = [...tab.children].filter((child) => child.tagName === 'SECTION');
    const rules = tab.querySelectorAll(':scope > [data-slot="divider"]');

    expect(drawn.length).toBeGreaterThan(1);
    expect(rules).toHaveLength(drawn.length - 1);
  });
});
