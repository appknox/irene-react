import { useMutation, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  DastAutomationService,
  type ApiScanParameterGroup,
} from '@irene/api/services/dast-automation';

import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { akNotify } from '@irene/ui/notify';

import {
  SectionEmpty,
  SectionLoader,
} from '@/features/projects/pages/project-settings/components/section-states';

import {
  dastAutomationKeys,
  scanParameterGroupsOptions,
} from '@/features/projects/queries/dast-automation';

import { ScenarioSection } from './scenario-section';
import { ScenarioStatusToggle } from './scenario-status-toggle';
import { StatusColumnHeader } from './status-column-header';

const column = createAkTableColumns<ApiScanParameterGroup>();

/**
 * The first-generation scenario table's columns.
 *
 * @param projectId - The project the scenarios belong to.
 * @param queryKey - The list a row's write re-reads.
 * @returns The columns, with the cells each draws.
 */
function parameterGroupColumns(projectId: number | string, queryKey: readonly unknown[]) {
  return column.columns([
    column.accessor('name', { header: () => akMT('scenario'), meta: { width: '200px' } }),

    column.display({
      id: 'status',
      header: () => <StatusColumnHeader />,
      meta: { width: '100px', align: 'right' },
      cell: ({ row }) => (
        <ScenarioStatusToggle
          hidesSpinner
          name={row.original.name}
          isActive={row.original.is_active}
          queryKey={queryKey}
          onSave={(isActive) =>
            DastAutomationService.updateScanParameterGroup(projectId, row.original.id, {
              name: row.original.name,
              description: row.original.description,
              is_active: isActive,
            })
          }
        />
      ),
    }),
  ]);
}

interface ScenarioListV1Props {
  projectId: number | string;
  onOpen: (scenarioId: number) => void;
}

/**
 * The project's first-generation scenarios, which a scan reads parameters from.
 *
 * @param props.projectId - The project the scenarios belong to.
 * @param props.onOpen - Opens one scenario.
 */
export function ScenarioListV1({ projectId, onOpen }: Readonly<ScenarioListV1Props>) {
  const {
    data,
    isPending,
    refetch: reloadGroups,
  } = useQuery(scanParameterGroupsOptions(projectId, true));

  const addScenario = useMutation({
    mutationFn: async ({ name, isActive }: { name: string; isActive: boolean }) => {
      const created = await DastAutomationService.createScanParameterGroup(projectId, {
        name,
        description: '',
      });

      if (isActive) {
        return DastAutomationService.updateScanParameterGroup(projectId, created.id, {
          name,
          description: '',
          is_active: true,
        });
      }

      return created;
    },

    onSuccess: () => {
      akNotify.success(akMT('dastAutomation.scenarioAdded'));
      void reloadGroups();
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('somethingWentWrong')),
  });

  const queryKey = dastAutomationKeys.scanParameterGroups(projectId);
  const columns = useMemo(() => parameterGroupColumns(projectId, queryKey), [projectId, queryKey]);
  const scenarios = data?.items ?? [];

  return (
    <ScenarioSection
      title={akMT('dastAutomation.automationScenarios')}
      adding={addScenario.isPending}
      onAdd={(name, isActive) => addScenario.mutate({ name, isActive })}
    >
      {isPending && <SectionLoader />}

      {!isPending && scenarios.length === 0 && (
        <SectionEmpty text={akMT('dastAutomation.noScenariosFound')} />
      )}

      {!isPending && scenarios.length > 0 && (
        <AkTable
          variant="semi-bordered"
          borderColor="dark"
          hoverable
          columns={columns}
          data={scenarios}
          getRowId={(scenario) => String(scenario.id)}
          caption={akMT('dastAutomation.automationScenarios')}
          onRowClick={(scenario) => onOpen(scenario.id)}
          data-test-dast-automation-scenario-table
        />
      )}
    </ScenarioSection>
  );
}
