import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { DastAutomationService, type ApiScenarioDetail } from '@irene/api/services/dast-automation';
import { SCENARIO_TYPES } from '@irene/api/services/dast-automation/types';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import { dastAutomationKeys } from '@/features/projects/queries/dast-automation';

import {
  areDraftsEqual,
  buildStepPayload,
  renumberSteps,
  stepsForRole,
  toScenarioDraft,
  type DraftRole,
  type DraftStep,
  type ScenarioDraft,
} from '../utils/scenario-draft';

import { validateStep, type StepValidationError } from '../utils/step-validation';

/** Adds the roles that were never saved, and says what id each of them was given. */
async function createAddedRoles(
  projectId: number | string,
  scenarioId: number,
  draft: ScenarioDraft
) {
  const idByKey = new Map<string, number>();

  for (const role of draft.roles) {
    if (role.id !== null) {
      idByKey.set(role.key, role.id);
    }
  }

  const added = draft.roles.filter((role) => role.id === null);

  if (added.length === 0) {
    return idByKey;
  }

  const created = await DastAutomationService.bulkCreateScenarioRoles(
    projectId,
    scenarioId,
    added.map((role) => role.name)
  );

  /* The server answers with names rather than the handles this screen uses, so
     each added role is matched back by its name. */
  for (const role of added) {
    const match = created.find((server) => server.name.toLowerCase() === role.name.toLowerCase());

    if (match) {
      idByKey.set(role.key, match.id);
    }
  }

  return idByKey;
}

/** Renames the roles the reader retitled. A role is removed as it is confirmed, not here. */
async function writeRoleChanges(
  projectId: number | string,
  scenarioId: number,
  draft: ScenarioDraft,
  saved: ScenarioDraft
) {
  const renamed = draft.roles.filter(
    (role) =>
      role.id !== null && saved.roles.find((before) => before.key === role.key)?.name !== role.name
  );

  for (const role of renamed) {
    if (role.id !== null) {
      await DastAutomationService.updateScenarioRole(projectId, scenarioId, role.id, role.name);
    }
  }
}

/**
 * Saves a login scenario: its roles first, then each role's steps.
 *
 * The roles go first because a step is written under the id of the role it
 * belongs to, which a role that was never saved does not have yet.
 */
async function saveLoginScenario(
  projectId: number | string,
  scenarioId: number,
  draft: ScenarioDraft,
  saved: ScenarioDraft
) {
  const idByKey = await createAddedRoles(projectId, scenarioId, draft);

  await writeRoleChanges(projectId, scenarioId, draft, saved);

  for (const role of draft.roles) {
    const roleId = idByKey.get(role.key);
    const steps = stepsForRole(draft.steps, role.key);
    const before = stepsForRole(saved.steps, role.key);

    if (roleId === undefined || JSON.stringify(steps) === JSON.stringify(before)) {
      continue;
    }

    await DastAutomationService.bulkUpdateRoleSteps(
      projectId,
      scenarioId,
      roleId,
      steps.map((step) => buildStepPayload(step, false))
    );
  }
}

/**
 * Holds one second-generation scenario while it is edited, and writes it back.
 *
 * Nothing is sent until the reader saves, so every edit lands on a copy of what
 * the server holds and Reset puts that copy back.
 *
 * @param projectId - The project the scenario belongs to.
 * @param detail - The scenario as the server last sent it.
 * @returns The draft, what is wrong with it, and the things a reader can do to it.
 */
export function useScenarioDraft(projectId: string, detail: ApiScenarioDetail | undefined) {
  const queryClient = useQueryClient();

  const saved = useMemo(
    () => (detail ? toScenarioDraft(detail) : { roles: [], steps: [] }),
    [detail]
  );

  const [draft, setDraft] = useState<ScenarioDraft>(saved);
  const [errors, setErrors] = useState<Map<string, StepValidationError>>(new Map());
  const [drawnFrom, setDrawnFrom] = useState(saved);

  /* A scenario that arrives, or one the server sent back after a save, starts
     the draft again. Done while rendering rather than in an effect, so the new
     scenario is never drawn through the old draft first. */
  if (drawnFrom !== saved) {
    setDrawnFrom(saved);
    setDraft(saved);
    setErrors(new Map());
  }

  const isLoginType = detail?.type === SCENARIO_TYPES.LOGIN;
  const hasUnsavedChanges = !areDraftsEqual(draft, saved);

  const save = useMutation({
    mutationFn: async () => {
      if (!detail) {
        return;
      }

      if (isLoginType) {
        await saveLoginScenario(projectId, detail.id, draft, saved);

        return;
      }

      await DastAutomationService.bulkUpdateScenarioSteps(
        projectId,
        detail.id,
        draft.steps.map((step) => buildStepPayload(step, true))
      );
    },

    onSuccess: () => {
      akNotify.success(akMT('dastAutomation.scenarioUpdated'));

      void queryClient.invalidateQueries({
        queryKey: dastAutomationKeys.scenarioDetail(projectId, detail?.id ?? ''),
      });
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('somethingWentWrong')),
  });

  /** Checks every step, and saves only when all of them are good. */
  const requestSave = () => {
    const found = new Map<string, StepValidationError>();

    for (const step of draft.steps) {
      const error = validateStep(step);

      if (error) {
        found.set(step.key, error);
      }
    }

    setErrors(found);

    if (found.size > 0) {
      akNotify.error(akMT('dastAutomation.validation.fixErrorsToSave'));

      return;
    }

    save.mutate();
  };

  const reset = () => {
    setDraft(saved);
    setErrors(new Map());
  };

  const clearStepError = (key: string, field?: 'identifier' | 'value') => {
    setErrors((current) => {
      const existing = current.get(key);

      if (!existing) {
        return current;
      }

      const next = new Map(current);

      if (!field) {
        next.delete(key);

        return next;
      }

      const remaining = { ...existing };

      delete remaining[field];

      if (!remaining.identifier && !remaining.value) {
        next.delete(key);
      } else {
        next.set(key, remaining);
      }

      return next;
    });
  };

  const writeSteps = (roleKey: string | null, steps: DraftStep[]) => {
    setDraft((current) => ({
      ...current,
      steps: [...current.steps.filter((step) => step.roleKey !== roleKey), ...renumberSteps(steps)],
    }));
  };

  const updateStep = (key: string, change: Partial<DraftStep>) => {
    setDraft((current) => ({
      ...current,
      steps: current.steps.map((step) => (step.key === key ? { ...step, ...change } : step)),
    }));
  };

  const renameRole = (key: string, name: string) => {
    setDraft((current) => ({
      ...current,
      roles: current.roles.map((role) => (role.key === key ? { ...role, name } : role)),
    }));
  };

  const addRole = (role: DraftRole, firstStep: DraftStep) => {
    setDraft((current) => ({
      roles: [...current.roles, role],
      steps: [...current.steps, firstStep],
    }));
  };

  const dropRole = (key: string) => {
    setDraft((current) => ({
      roles: current.roles.filter((role) => role.key !== key),
      steps: current.steps.filter((step) => step.roleKey !== key),
    }));

    setErrors((current) => {
      const next = new Map(current);

      for (const step of draft.steps.filter((held) => held.roleKey === key)) {
        next.delete(step.key);
      }

      return next;
    });
  };

  const removeRole = useMutation({
    mutationFn: async (role: DraftRole) => {
      if (role.id === null || !detail) {
        return;
      }

      await DastAutomationService.deleteScenarioRole(projectId, detail.id, role.id);
    },

    onSuccess: (_result, role) => {
      // A role that was never saved is only in the draft, so taking it out of the draft is all of it.
      if (role.id === null) {
        dropRole(role.key);

        return;
      }

      akNotify.success(akMT('dastAutomation.roleDeleted'));

      void queryClient.invalidateQueries({
        queryKey: dastAutomationKeys.scenarioDetail(projectId, detail?.id ?? ''),
      });
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('somethingWentWrong')),
  });

  // The modal stays open while the role is removed, so the write always resolves for it to close on.
  const confirmRemoveRole = (role: DraftRole) =>
    removeRole.mutateAsync(role).catch(() => undefined);

  return {
    draft,
    errors,
    isLoginType,
    hasUnsavedChanges,
    isSaving: save.isPending,
    isRemovingRole: removeRole.isPending,
    requestSave,
    reset,
    clearStepError,
    writeSteps,
    updateStep,
    renameRole,
    addRole,
    removeRole: confirmRemoveRole,
  };
}
