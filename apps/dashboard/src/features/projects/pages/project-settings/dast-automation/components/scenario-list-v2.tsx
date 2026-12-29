import { useMutation, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { DastAutomationService, type ApiScenario } from '@irene/api/services/dast-automation';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { akNotify } from '@irene/ui/notify';

import {
  SectionEmpty,
  SectionLoader,
} from '@/features/projects/pages/project-settings/components/section-states';

import { dastAutomationKeys, scenariosOptions } from '@/features/projects/queries/dast-automation';

import { EditScenarioButton } from './edit-scenario-button';
import { ScenarioSection } from './scenario-section';
import { ScenarioStatusToggle } from './scenario-status-toggle';
import { StatusColumnHeader } from './status-column-header';

const column = createAkTableColumns<ApiScenario>();

/**
 * The scenario table's columns.
 *
 * The two trailing columns are one width, so the toggle and the control beside
 * it sit under headings of the same size rather than under whatever the text in
 * each happens to need.
 *
 * @param projectId - The project the scenarios belong to.
 * @param queryKey - The list a row's write re-reads.
 * @returns The columns, with the cells each draws.
 */
function scenarioColumns(projectId: number | string, queryKey: readonly unknown[]) {
  return column.columns([
    column.accessor('name', { header: () => akMT('scenario'), meta: { width: '200px' } }),

    column.display({
      id: 'status',
      header: () => <StatusColumnHeader />,
      meta: { width: '50px', align: 'center' },
      cell: ({ row }) => (
        <ScenarioStatusToggle
          hidesSpinner
          name={row.original.name}
          isActive={row.original.is_active}
          queryKey={queryKey}
          onSave={(isActive) =>
            DastAutomationService.updateScenario(projectId, row.original.id, {
              name: row.original.name,
              description: row.original.description,
              is_active: isActive,
            })
          }
        />
      ),
    }),

    column.display({
      id: 'action',
      header: () => akMT('action'),
      meta: { width: '50px', align: 'right' },
      cell: ({ row }) => (
        <EditScenarioButton projectId={projectId} scenario={row.original} queryKey={queryKey} />
      ),
    }),
  ]);
}

interface ScenarioListV2Props {
  projectId: number | string;
  showsGeneration: boolean;
  onOpen: (scenarioId: number) => void;
}

/**
 * The project's second-generation scenarios, which a scan replays steps from.
 *
 * @param props.projectId - The project the scenarios belong to.
 * @param props.showsGeneration - Whether the heading names this as the second generation.
 * @param props.onOpen - Opens one scenario.
 */
export function ScenarioListV2({
  projectId,
  showsGeneration,
  onOpen,
}: Readonly<ScenarioListV2Props>) {
  const { data, isPending, refetch: reloadScenarios } = useQuery(scenariosOptions(projectId, true));

  const createScenario = useMutation({
    mutationFn: ({ name, isActive }: { name: string; isActive: boolean }) =>
      DastAutomationService.createScenario(projectId, {
        name,
        description: '',
        is_active: isActive,
      }),

    onSuccess: () => {
      akNotify.success(akMT('dastAutomation.scenarioAdded'));
      void reloadScenarios();
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('somethingWentWrong')),
  });

  const queryKey = dastAutomationKeys.scenarios(projectId);
  const columns = useMemo(() => scenarioColumns(projectId, queryKey), [projectId, queryKey]);
  const scenarios = data?.items ?? [];

  const title = showsGeneration
    ? `${akMT('dastAutomation.automationScenarios')} - v2`
    : akMT('dastAutomation.automationScenarios');

  return (
    <ScenarioSection
      title={title}
      adding={createScenario.isPending}
      onAdd={(name, isActive) => createScenario.mutate({ name, isActive })}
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
          data-test-dast-automation-scenario-table-v2
        />
      )}
    </ScenarioSection>
  );
}
