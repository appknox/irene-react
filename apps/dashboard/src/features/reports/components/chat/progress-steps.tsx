import { useId, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { RunningProgress } from '@/features/reports/components/chat/running-progress';

interface ProgressStepsProps {
  steps: string[];
  seconds: number | null;
  running: boolean;
  /** Whether the turn was stopped before it finished. */
  stopped?: boolean;
  /** Whether Stop was asked for the running turn. */
  stopping?: boolean;
  /** Whether the connection to Luna is lost while the turn runs. */
  reconnecting?: boolean;
}

/**
 * Reads how a finished turn went: "Thought for N seconds", or "Stopped after N seconds" when it
 * was stopped, falling back to the brief wording when no time was recorded.
 *
 * @param stopped - Whether the turn was stopped before it finished.
 * @param seconds - How long Luna worked, when recorded.
 * @returns The line shown above the reply.
 */
function finishedLabel(stopped: boolean, seconds: number | null) {
  if (seconds !== null && seconds > 0) {
    return stopped
      ? akMT('reportModule.chat.stoppedAfter', { seconds })
      : akMT('reportModule.chat.thoughtFor', { seconds });
  }

  return stopped
    ? akMT('reportModule.chat.stoppedBriefly')
    : akMT('reportModule.chat.thoughtBriefly');
}

/** The steps of a finished turn as a list, each ticked. */
function StepList({ steps }: Readonly<{ steps: string[] }>) {
  return (
    <ol className="flex flex-col gap-1.5" data-test-progress-steps>
      {steps.map((label) => (
        <li key={label} className="flex items-center gap-2 text-md text-foreground-muted">
          <AkIcon name="material-symbols:check" className="size-3.5 text-success" />

          {label}
        </li>
      ))}
    </ol>
  );
}

/**
 * What Luna did before it answered, as one line above its reply. While it
 * works the run's own view stands in, as the design draws it.
 *
 * Once Luna has answered it reads "Thought for N seconds" in a polite live
 * region, and folds open to the steps.
 *
 * @param props.steps - The step labels so far, without repeats.
 * @param props.seconds - How long Luna worked, once it has finished.
 * @param props.running - Whether Luna is still working.
 * @param props.stopped - Whether the turn was stopped, which reads "Stopped after N seconds".
 * @param props.stopping - Whether Stop was asked for the running turn.
 * @param props.reconnecting - Whether the connection to Luna is lost while it runs.
 */
export function ProgressSteps({
  steps,
  seconds,
  running,
  stopped = false,
  stopping = false,
  reconnecting = false,
}: Readonly<ProgressStepsProps>) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  if (running) {
    return <RunningProgress steps={steps} stopping={stopping} reconnecting={reconnecting} />;
  }

  const label = finishedLabel(stopped, seconds);

  const text = <span data-test-status-text>{label}</span>;

  if (steps.length === 0) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-1.5 text-md text-foreground-muted"
        data-test-thought
      >
        <AkIcon name="material-symbols:auto-awesome-outline" />

        {text}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2" data-test-thought>
      <AkButton
        variant="text"
        color="neutral"
        noPadding
        aria-expanded={open}
        aria-controls={listId}
        className="
          h-auto w-fit gap-1.5 text-md font-normal
          hover:text-foreground hover:no-underline
          focus-visible:no-underline
        "
        onClick={() => setOpen(!open)}
      >
        <AkIcon name="material-symbols:auto-awesome-outline" className="size-[1em]" />

        <span role="status" aria-live="polite">
          {text}
        </span>

        <AkIcon
          name={open ? 'material-symbols:keyboard-arrow-down' : 'material-symbols:chevron-right'}
          className="size-[1em]"
        />
      </AkButton>

      <div id={listId} hidden={!open}>
        {open && <StepList steps={steps} />}
      </div>
    </div>
  );
}
