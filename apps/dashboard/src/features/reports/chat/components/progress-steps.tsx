import { useId, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';

interface ProgressStepsProps {
  steps: string[];
  seconds: number | null;
  running: boolean;
}

/** The steps as a list: finished ones ticked, the one in progress marked. */
function StepList({ steps, running }: Readonly<{ steps: string[]; running: boolean }>) {
  return (
    <ol className="flex flex-col gap-1.5" data-test-progress-steps>
      {steps.map((label, index) => {
        const inProgress = running && index === steps.length - 1;

        return (
          <li key={label} className="flex items-center gap-2 text-md text-foreground-muted">
            <AkIcon
              name={inProgress ? 'material-symbols:chevron-right' : 'material-symbols:check'}
              className={cn('size-3.5', !inProgress && 'text-success')}
            />

            {label}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * What Luna did before it answered, as one line above its reply.
 *
 * While it works the line is the current step (or "Thinking…") as shimmer
 * text, a gradient sweeping across it; under reduced motion it is plain muted
 * text. The line is a polite live region, so the steps are announced as they
 * arrive. Once Luna has answered it reads "Thought for N seconds", with no
 * shimmer. Either way it folds open to the steps.
 *
 * @param props.steps - The step labels so far, without repeats.
 * @param props.seconds - How long Luna worked, once it has finished.
 * @param props.running - Whether Luna is still working.
 */
export function ProgressSteps({ steps, seconds, running }: Readonly<ProgressStepsProps>) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  const label = running
    ? (steps.at(-1) ?? akMT('reportModule.chat.thinking'))
    : seconds && seconds > 0
      ? akMT('reportModule.chat.thoughtFor', { seconds })
      : akMT('reportModule.chat.thoughtBriefly');

  const text = (
    <span
      className={cn(
        running &&
          `
            animate-shimmer bg-size-[200%_100%] bg-clip-text text-transparent
            bg-[linear-gradient(110deg,var(--color-foreground-muted)_35%,var(--color-foreground)_50%,var(--color-foreground-muted)_65%)]
            motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-foreground-muted
          `
      )}
      data-test-status-text
      data-shimmer={running}
    >
      {label}
    </span>
  );

  if (steps.length === 0) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-1.5 text-md text-foreground-muted"
        data-test-thought
        data-test-progress-running={running || undefined}
      >
        <AkIcon name="material-symbols:auto-awesome-outline" />

        {text}
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-2"
      data-test-thought
      data-test-progress-running={running || undefined}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        className="
          inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-sm text-md
          text-foreground-muted
          hover:text-foreground
          focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none
        "
        onClick={() => setOpen(!open)}
      >
        <AkIcon name="material-symbols:auto-awesome-outline" />

        <span role="status" aria-live="polite">
          {text}
        </span>

        <AkIcon
          name={open ? 'material-symbols:keyboard-arrow-down' : 'material-symbols:chevron-right'}
        />
      </button>

      <div id={listId} hidden={!open}>
        {open && <StepList steps={steps} running={running} />}
      </div>
    </div>
  );
}
