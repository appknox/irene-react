import { useQuery } from '@tanstack/react-query';

import { SCENARIO_STEP_ACTIONS } from '@irene/api/services/dast-automation/types';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { cn } from '@irene/ui/cn';

import { scenarioDetailOptions } from '@/features/projects/queries/dast-automation';
import { projectOptions } from '@/features/projects/queries/projects';
import { useScrollToTop } from '@/hooks/use-scroll-to-top';

import {
  buildStep,
  MAX_LOGIN_ROLES,
  nextDraftKey,
  stepsForRole,
  toScenarioDraft,
  type DraftStep,
} from './utils/scenario-draft';

import { ScenarioV2Header } from './components/scenario-v2-header';
import { ScenarioV2Skeleton } from './components/scenario-v2-skeleton';
import { StepsEmpty } from './components/steps-empty';
import { StepsTable } from './components/steps-table';
import { useScenarioDraft } from './hooks/use-scenario-draft';
import { configForAction, type StepActionConfig } from './utils/step-actions';

interface DastScenarioV2PageProps {
  projectId: string;
  scenarioId: string;
  onDeleted: () => void;
}

/**
 * One second-generation scenario: the steps a scheduled scan replays, and the
 * people it replays them as.
 *
 * Every edit lands on a copy of what the server holds. Nothing is written until
 * the reader saves, and Reset puts the copy back.
 *
 * @param props.projectId - The project the scenario belongs to.
 * @param props.scenarioId - The scenario to open.
 * @param props.onDeleted - Called once the scenario is gone, to leave the screen.
 */
export function DastScenarioV2Page({
  projectId,
  scenarioId,
  onDeleted,
}: Readonly<DastScenarioV2PageProps>) {
  useScrollToTop();

  const { data: project } = useQuery(projectOptions(projectId));
  const detailQuery = useQuery(scenarioDetailOptions(projectId, scenarioId));
  const scenarioData = detailQuery.data;

  const {
    draft,
    errors,
    isLoginType,
    hasUnsavedChanges,
    isSaving,
    requestSave,
    reset,
    clearStepError,
    writeSteps,
    renameRole,
    addRole,
    removeRole,
    isRemovingRole,
  } = useScenarioDraft(projectId, scenarioData);

  if (detailQuery.isPending || !scenarioData) {
    return <ScenarioV2Skeleton />;
  }

  const savedDraft = toScenarioDraft(scenarioData);

  const editedKeys = new Set(
    draft.steps
      .filter((step) => {
        const before = savedDraft.steps.find((other) => other.key === step.key);

        return !before || JSON.stringify(before) !== JSON.stringify(step);
      })
      .map((step) => step.key)
  );

  const isScenarioEmpty = isLoginType ? draft.roles.length === 0 : draft.steps.length === 0;

  const deleteReason = isLoginType
    ? akMT('dastAutomation.roleAtLeastOneStepRequired')
    : akMT('dastAutomation.atLeastOneStepRequired');

  /** A login step always belongs to a role, so the first one brings a role with it. */
  const addFirstStep = (config: StepActionConfig) => {
    if (!isLoginType) {
      writeSteps(null, [buildStep(config, null, [])]);

      return;
    }

    const role = { key: nextDraftKey(), id: null, name: `User Role #${draft.roles.length + 1}` };

    addRole(role, buildStep(config, role.key, []));
  };

  /** A new role starts with one tap, which is what the host seeds it with. */
  const addAnotherRole = () => {
    const tap = configForAction(SCENARIO_STEP_ACTIONS.TAP);

    if (!tap) {
      return;
    }

    const role = { key: nextDraftKey(), id: null, name: `User Role #${draft.roles.length + 1}` };

    addRole(role, buildStep(tap, role.key, []));
  };

  const buildStepsTableProps = (roleKey: string | null, steps: DraftStep[]) => ({
    projectId,
    scenarioId: scenarioData.id,
    platform: project?.platform,
    steps,
    errors,
    editedKeys,
    deleteReason,
    onStepsChange: (next: DraftStep[]) => writeSteps(roleKey, next),
    onClearError: clearStepError,
  });

  return (
    <div
      className={cn(
        'flex w-full flex-col pt-1.75 pb-7',
        draft.roles.length > 1 ? 'gap-5' : 'gap-0'
      )}
      data-test-dast-scenario-v2
    >
      <div className="flex w-full flex-col gap-5">
        <ScenarioV2Header projectId={projectId} scenarioData={scenarioData} onDeleted={onDeleted} />

        <div className="flex min-h-0 w-full flex-col overflow-x-auto">
          {isScenarioEmpty && <StepsEmpty onAdd={addFirstStep} />}

          {!isScenarioEmpty && isLoginType && (
            <div className="flex w-full flex-col gap-5.25">
              {draft.roles.map((role, index) => (
                <StepsTable
                  key={role.key}
                  {...buildStepsTableProps(role.key, stepsForRole(draft.steps, role.key))}
                  role={role}
                  isFirstRole={index === 0}
                  isLastRole={index === draft.roles.length - 1}
                  canAddRole={draft.roles.length < MAX_LOGIN_ROLES}
                  onRename={(name) => renameRole(role.key, name)}
                  onRemoveRole={() => removeRole(role)}
                  onAddRole={addAnotherRole}
                  isRemovingRole={isRemovingRole}
                />
              ))}
            </div>
          )}

          {!isScenarioEmpty && !isLoginType && (
            <StepsTable {...buildStepsTableProps(null, draft.steps)} />
          )}
        </div>
      </div>

      {!isScenarioEmpty && (
        <div
          className="
            sticky -bottom-1.5 z-1 flex w-full items-center gap-2.5 rounded-xs border border-border
            bg-background px-5.25 py-4.25 shadow-8
          "
          data-test-scenario-v2-footer
        >
          <AkButton
            loading={isSaving}
            disabled={!hasUnsavedChanges}
            onClick={requestSave}
            data-test-scenario-v2-save
          >
            {akMT('save')}
          </AkButton>

          <AkButton
            variant="outlined"
            color="neutral"
            disabled={isSaving}
            onClick={reset}
            data-test-scenario-v2-reset
          >
            {akMT('reset')}
          </AkButton>
        </div>
      )}
    </div>
  );
}
