import { Fragment } from 'react';

import { AkDivider } from '@irene/ui/ak-divider';

import { useOrganization } from '@/hooks/use-organization';

import { DeviceRegistrationPanel } from './components/device-registration';
import { EditAnalysisPanel } from './components/edit-analysis';
import { EmailDomainsPanel } from './components/email-domains';
import { FileCleanupPanel } from './components/file-cleanup';
import { OrganizationArchivePanel } from './components/organization-archive';
import { OrganizationMfaPanel } from './components/organization-mfa';
import { RegulatoryPreferencesPanel } from './components/regulatory-preferences';
import { SigningCertificatePanel } from './components/signing-certificate';
import { SsoSettingsPanel } from './components/sso-settings';

/**
 * The first tab of the organization's settings.
 *
 * Which sections are drawn depends on the account and on what the organization
 * has, exactly as irene's own template decides it: the first three are an
 * owner's alone, single sign-on appears only where the organization has that
 * feature, the email domains are read by everyone but changed only by an owner,
 * and the two device sections need the organization's own devices to be allowed
 * — the certificate one also needs registration to be on.
 *
 * Every section but the last is followed by a rule, which is how irene sets
 * them apart, and the whole tab sits on white with irene's own padding —
 * 21px above, 28px either side and 70px below.
 *
 * The page is not held back as a whole: a section with nothing to read is drawn
 * at once, and one still reading its own answer stands in for itself.
 */
export function OrganizationSettingsPage() {
  const { me, selected, features } = useOrganization();

  const isOwner = Boolean(me?.is_owner);
  const hasSso = Boolean(features().sso);
  const hasCyod = Boolean(features().cyod);

  /* The certificate is only of use once devices may be registered against it. */
  const allowsDeviceRegistration = hasCyod && Boolean(selected?.cyod_registration_enabled);

  const sections = [
    { key: 'edit-analysis', shows: isOwner, panel: <EditAnalysisPanel /> },
    { key: 'regulatory-preferences', shows: isOwner, panel: <RegulatoryPreferencesPanel /> },
    { key: 'mfa', shows: isOwner, panel: <OrganizationMfaPanel /> },
    { key: 'sso', shows: hasSso, panel: <SsoSettingsPanel /> },

    {
      key: 'email-domains',
      shows: true,
      panel: <EmailDomainsPanel isEditable={isOwner} />,
    },

    {
      key: 'device-registration',
      shows: isOwner && hasCyod,
      panel: <DeviceRegistrationPanel />,
    },

    {
      key: 'signing-certificate',
      shows: isOwner && allowsDeviceRegistration,
      panel: <SigningCertificatePanel />,
    },

    { key: 'archive', shows: true, panel: <OrganizationArchivePanel /> },
    { key: 'file-cleanup', shows: true, panel: <FileCleanupPanel /> },
  ];

  const drawn = sections.filter((section) => section.shows);

  return (
    <div className="flex w-full flex-col bg-background px-7 pt-5.25 pb-17.5" data-test-org-settings>
      {drawn.map((section, index) => (
        <Fragment key={section.key}>
          {section.panel}

          {index < drawn.length - 1 && <AkDivider color="dark" className="my-5.25" />}
        </Fragment>
      ))}
    </div>
  );
}
