import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { Fragment, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { queryClient } from '@irene/api';
import { SCENARIO_STEP_ACTIONS, SCENARIO_TYPES } from '@irene/api/services/dast-automation/types';
import { TranslationsProvider } from '@irene/translations/provider';
import { akNotify } from '@irene/ui/notify';

import {
  buildScenarioDetail,
  buildScenarioRole,
  buildScenarioStep,
} from '@tests/factories/dast-automation';

import { useScenarioDraft } from '@/features/projects/pages/project-settings/dast-automation/scenario-v2/hooks/use-scenario-draft';
import { server } from '@tests/server';

const PROJECT_ID = '77';

const wrapper = ({ children }: Readonly<{ children: ReactNode }>) => (
  <TranslationsProvider>
    <QueryClientProvider client={queryClient}>
      <Fragment>{children}</Fragment>
    </QueryClientProvider>
  </TranslationsProvider>
);

/** A step the validator refuses on both of its fields. */
const brokenStep = () =>
  buildScenarioStep({
    id: 1,
    action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
    identifier: '',
    value: '',
  });

describe('useScenarioDraft', () => {
  beforeEach(() => {
    queryClient.clear();
    vi.spyOn(akNotify, 'error').mockReturnValue('');
    vi.spyOn(akNotify, 'success').mockReturnValue('');
  });

  it('writes nothing while the scenario has not arrived', async () => {
    const { result } = renderHook(() => useScenarioDraft(PROJECT_ID, undefined), { wrapper });

    act(() => result.current.requestSave());

    await waitFor(() => expect(akNotify.success).toHaveBeenCalled());

    expect(result.current.draft).toEqual({ roles: [], steps: [] });
  });

  it('asks the server for nothing when a role of an unarrived scenario is removed', async () => {
    const { result } = renderHook(() => useScenarioDraft(PROJECT_ID, undefined), { wrapper });

    await act(async () => {
      await result.current.removeRole({ key: 'role-3', id: 3, name: 'Admin' });
    });

    expect(akNotify.success).toHaveBeenCalled();
  });

  it('reports a refused save', async () => {
    const detail = buildScenarioDetail({
      id: 9,
      type: SCENARIO_TYPES.OTHER,
      steps: [buildScenarioStep({ id: 1, identifier: 'login', value: '1' })],
    });

    server.use(
      http.put(`*/projects/${PROJECT_ID}/scenarios/9/steps/bulk_update`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    const { result } = renderHook(() => useScenarioDraft(PROJECT_ID, detail), { wrapper });

    act(() => result.current.requestSave());

    await waitFor(() =>
      expect(akNotify.error).toHaveBeenCalledWith('Something went wrong, please try again')
    );
  });

  it('reports a refused role removal', async () => {
    const role = buildScenarioRole({ id: 4, name: 'Admin' });

    const detail = buildScenarioDetail({
      id: 9,
      type: SCENARIO_TYPES.LOGIN,
      roles: [role],
      steps: [],
    });

    server.use(
      http.delete(`*/projects/${PROJECT_ID}/scenarios/9/roles/4`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    const { result } = renderHook(() => useScenarioDraft(PROJECT_ID, detail), { wrapper });

    await act(async () => {
      await result.current.removeRole(result.current.draft.roles[0]);
    });

    expect(akNotify.error).toHaveBeenCalledWith('Something went wrong, please try again');
  });

  it('clears every error held against a step', async () => {
    const detail = buildScenarioDetail({ id: 9, steps: [brokenStep()] });

    const { result } = renderHook(() => useScenarioDraft(PROJECT_ID, detail), { wrapper });

    act(() => result.current.requestSave());

    await waitFor(() => expect(result.current.errors.get('step-1')).toBeDefined());

    act(() => result.current.clearStepError('step-1'));

    expect(result.current.errors.size).toBe(0);
  });

  it('clears one field and keeps what is wrong with the other', async () => {
    const detail = buildScenarioDetail({ id: 9, steps: [brokenStep()] });

    const { result } = renderHook(() => useScenarioDraft(PROJECT_ID, detail), { wrapper });

    act(() => result.current.requestSave());

    await waitFor(() => expect(result.current.errors.get('step-1')?.identifier).toBeDefined());

    act(() => result.current.clearStepError('step-1', 'identifier'));

    expect(result.current.errors.get('step-1')?.identifier).toBeUndefined();
    expect(result.current.errors.get('step-1')?.value).toBeDefined();

    act(() => result.current.clearStepError('step-1', 'value'));

    expect(result.current.errors.size).toBe(0);
  });

  it('holds no error for a step that was never refused', async () => {
    const detail = buildScenarioDetail({ id: 9, steps: [brokenStep()] });

    const { result } = renderHook(() => useScenarioDraft(PROJECT_ID, detail), { wrapper });

    act(() => result.current.clearStepError('step-1'));

    expect(result.current.errors.size).toBe(0);
  });

  it('changes one step and leaves the others as they were', () => {
    const detail = buildScenarioDetail({
      id: 9,
      steps: [
        buildScenarioStep({ id: 1, order: 1, identifier: 'first' }),
        buildScenarioStep({ id: 2, order: 2, identifier: 'second' }),
      ],
    });

    const { result } = renderHook(() => useScenarioDraft(PROJECT_ID, detail), { wrapper });

    act(() => result.current.updateStep('step-1', { identifier: 'renamed' }));

    expect(result.current.draft.steps[0].identifier).toBe('renamed');
    expect(result.current.draft.steps[1].identifier).toBe('second');
  });

  it('renames one role and leaves the others as they were', () => {
    const detail = buildScenarioDetail({
      id: 9,
      type: SCENARIO_TYPES.LOGIN,
      roles: [
        buildScenarioRole({ id: 1, name: 'Admin' }),
        buildScenarioRole({ id: 2, name: 'Guest' }),
      ],
      steps: [],
    });

    const { result } = renderHook(() => useScenarioDraft(PROJECT_ID, detail), { wrapper });

    act(() => result.current.renameRole('role-1', 'Owner'));

    expect(result.current.draft.roles[0].name).toBe('Owner');
    expect(result.current.draft.roles[1].name).toBe('Guest');
  });
});
