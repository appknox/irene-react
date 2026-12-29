import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkToggle } from '@irene/ui/ak-toggle';
import { akNotify } from '@irene/ui/notify';

interface ScenarioStatusToggleProps {
  name: string;
  isActive: boolean;
  queryKey: readonly unknown[];
  onSave: (isActive: boolean) => Promise<unknown>;
  hidesSpinner?: boolean;
}

/**
 * Whether one scenario is used by a scheduled scan.
 *
 * The click is stopped here so switching a scenario on never also opens it.
 *
 * @param props.name - The scenario, named for a screen reader.
 * @param props.isActive - Whether it is used now.
 * @param props.queryKey - The list this scenario is read from, re-read once the state is saved.
 * @param props.onSave - Saves the new state.
 * @param props.hidesSpinner - Leaves out the spinner drawn beside the toggle while the save is
 * in flight. A row in a list does without it, because the row has no space for it.
 */
export function ScenarioStatusToggle({
  name,
  isActive,
  queryKey,
  onSave,
  hidesSpinner,
}: Readonly<ScenarioStatusToggleProps>) {
  const queryClient = useQueryClient();

  const saveStatus = useMutation({
    mutationFn: onSave,

    onSuccess: async () => {
      akNotify.success(akMT('dastAutomation.scenarioStatusUpdated'));
      await queryClient.invalidateQueries({ queryKey });
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('somethingWentWrong')),
  });

  // The state being saved, so the toggle moves as it is clicked, and goes back on a refusal.
  const checked = saveStatus.isPending ? (saveStatus.variables ?? isActive) : isActive;

  return (
    <div className="flex items-center justify-end gap-1.75 pr-3.5">
      <AkToggle
        size="small"
        className="m-0"
        checked={checked}
        disabled={saveStatus.isPending}
        aria-label={name}
        onCheckedChange={(next) => saveStatus.mutate(next)}
        /*
          Only the switch itself is kept from the row, so the rest of the cell
          still opens the scenario the way every other cell does.
        */
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
        data-test-dast-automation-scenario-toggle
      />

      {!hidesSpinner && saveStatus.isPending && <AkSpinner className="size-3.5" />}
    </div>
  );
}
