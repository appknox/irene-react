import { useQuery } from '@tanstack/react-query';

import {
  scanParameterGroupOptions,
  scanParametersOptions,
} from '@/features/projects/queries/dast-automation';

import { SectionLoader } from '@/features/projects/pages/project-settings/components/section-states';
import { useScrollToTop } from '@/hooks/use-scroll-to-top';

import { AddParameterForm } from './components/add-parameter-form';
import { ParameterColumns } from './components/parameter-columns';
import { ParameterItem } from './components/parameter-item';
import { ParametersEmpty } from './components/parameters-empty';
import { ScenarioHeader } from './components/scenario-header';

interface DastScenarioPageProps {
  projectId: string;
  scenarioId: string;
  onDeleted: () => void;
}

/**
 * One first-generation scenario, and the parameters a scheduled scan is given.
 *
 * @param props.projectId - The project the scenario belongs to.
 * @param props.scenarioId - The scenario to open.
 * @param props.onDeleted - Called once the scenario is gone, to leave the screen.
 */
export function DastScenarioPage({
  projectId,
  scenarioId,
  onDeleted,
}: Readonly<DastScenarioPageProps>) {
  const { data: scenario } = useQuery(scanParameterGroupOptions(scenarioId));
  const parameters = useQuery(scanParametersOptions(scenarioId));

  useScrollToTop();

  return (
    <div data-test-dast-scenario>
      <div className="flex w-full flex-col gap-5 pt-5.25 pb-7">
        {scenario && (
          <ScenarioHeader projectId={projectId} scenario={scenario} onDeleted={onDeleted} />
        )}

        <div className="flex w-full flex-col overflow-x-auto">
          <ParameterColumns />

          <AddParameterForm scenarioId={scenarioId} />

          {parameters.isPending && <SectionLoader />}

          {!parameters.isPending && (parameters.data?.items.length ?? 0) === 0 && (
            <ParametersEmpty />
          )}

          {!parameters.isPending && (parameters.data?.items.length ?? 0) > 0 && (
            <div className="flex w-full flex-col">
              {parameters.data?.items.map((parameter) => (
                <ParameterItem
                  key={parameter.id}
                  scenarioId={scenarioId}
                  scenarioName={scenario?.name ?? ''}
                  parameter={parameter}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
