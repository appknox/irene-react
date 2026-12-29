import { useQuery } from '@tanstack/react-query';
import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';

import { SettingsBlock } from '@/features/projects/pages/project-settings/components/settings-block';
import { projectOptions } from '@/features/projects/queries/projects';
import { useOrganization } from '@/hooks/use-organization';

import { AddCollaboratorDrawer } from './components/add-collaborator-drawer';
import { AddTeamDrawer } from './components/add-team-drawer';
import { ApiScanAutomation } from './components/api-scan-automation';
import { ApiUrlFilter } from './components/api-url-filter';
import { CollaboratorsTable } from './components/collaborators-table';
import { ProxySettings } from './components/proxy-settings';
import { TeamsTable } from './components/teams-table';

interface GeneralSettingsProps {
  projectId: string;
}

/**
 * The general settings of one project.
 *
 * Two blocks are withheld: the API scan automation switch unless the
 * organization holds the `automated_apiscan` feature, and both add controls
 * unless the account administers the organization. The signing certificate
 * block is a recorded gap, listed in `DESIGN-DECISIONS.md`.
 *
 * @param props.projectId - The project whose settings these are.
 */
export function GeneralSettings({ projectId }: Readonly<GeneralSettingsProps>) {
  const { data: project } = useQuery(projectOptions(projectId));
  const organization = useOrganization();

  const organizationId = organization.selectedId();
  const isAdmin = organization.isAdmin();
  const profileId = project?.active_profile_id ?? '';
  const showsApiScanAutomation = organization.features().automated_apiscan;

  return (
    <div
      className="mb-5.25 flex flex-col border border-t-0 border-border bg-background"
      data-test-project-settings-general
    >
      <SettingsBlock
        title={akMT('proxySettingsTitle')}
        description={akMT('proxySettingsDescription')}
        fullWidth
      >
        <ProxySettings profileId={profileId} />
      </SettingsBlock>

      <AkDivider color="dark" />

      <SettingsBlock
        title={akMT('templates.apiScanURLFilter')}
        description={akMT('otherTemplates.specifyTheURL')}
      >
        <ApiUrlFilter profileId={profileId} />
      </SettingsBlock>

      {showsApiScanAutomation && (
        <Fragment>
          <AkDivider color="dark" />

          <section
            className="flex w-9/12 flex-col gap-3.5 px-5.25 py-3.5"
            aria-label={akMT('apiScanAutomation.title')}
          >
            <ApiScanAutomation profileId={profileId} />
          </section>
        </Fragment>
      )}

      <AkDivider color="dark" />

      <SettingsBlock
        title={akMT('teams')}
        action={
          isAdmin ? <AddTeamDrawer organizationId={organizationId} projectId={projectId} /> : null
        }
      >
        <TeamsTable organizationId={organizationId} projectId={projectId} isAdmin={isAdmin} />
      </SettingsBlock>

      <AkDivider color="dark" />

      <SettingsBlock
        title={akMT('collaborators')}
        action={
          isAdmin ? (
            <AddCollaboratorDrawer organizationId={organizationId} projectId={projectId} />
          ) : null
        }
      >
        <CollaboratorsTable
          organizationId={organizationId}
          projectId={projectId}
          isAdmin={isAdmin}
        />
      </SettingsBlock>
    </div>
  );
}
