import { useEffect, useId, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';
import { AiMark } from '@/features/reports/chat/components/ai-mark';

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

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Whole seconds since the run started showing, ticking once a second. */
function useElapsed() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const started = Date.now();

    const timer = window.setInterval(
      () => setSeconds(Math.floor((Date.now() - started) / 1000)),
      1000
    );

    return () => window.clearInterval(timer);
  }, []);

  return seconds;
}

/** A line that types itself out behind a blinking caret, two characters every 28ms; under reduced motion it is there at once. */
function TypedLine({ text }: Readonly<{ text: string }>) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? text.length : 0));

  /* Each line is keyed by its text, so it types once, from its first render. */
  useEffect(() => {
    if (prefersReducedMotion()) {
      return;
    }

    let count = 0;

    const timer = window.setInterval(() => {
      count += 2;
      setShown(Math.min(count, text.length));

      if (count >= text.length) {
        window.clearInterval(timer);
      }
    }, 28);

    return () => window.clearInterval(timer);
  }, [text]);

  return (
    <span>
      {text.slice(0, shown)}

      {shown < text.length && (
        <span
          aria-hidden
          className="
            ml-0.5 inline-block h-[1em] w-0.5 animate-ai-caret bg-primary align-[-2px]
            motion-reduce:animate-none
          "
        />
      )}
    </span>
  );
}

/** How long a run goes without a new step before the line under the title says it is slow. */
const SLOW_AFTER_SECONDS = 15;

/**
 * Luna at work: its mark turning, the current step as a title that slides in
 * and shimmers, the seconds so far, and the finished steps typing out under a
 * rule, which a round toggle folds away. A run that goes 15 seconds without a
 * new step says it is slow, until the next step. Once Stop is asked for, the
 * title is "Stopping…"; while the connection is lost, the line under the title
 * says so instead of calling the run slow.
 *
 * @param props.steps - The step labels so far, without repeats.
 * @param props.stopping - Whether Stop was asked for.
 * @param props.reconnecting - Whether the connection to Luna is lost.
 */
function RunningProgress({
  steps,
  stopping = false,
  reconnecting = false,
}: Readonly<{ steps: string[]; stopping?: boolean; reconnecting?: boolean }>) {
  const [open, setOpen] = useState(true);
  const listId = useId();
  const elapsed = useElapsed();
  const working = steps.length > 0 ? steps : [akMT('reportModule.chat.thinking')];
  const titles = stopping ? [...working, akMT('reportModule.chat.stopping')] : working;
  const current = titles.length - 1;
  const done = stopping ? steps : steps.slice(0, -1);
  /* When the steps last changed, in seconds since the run started: a new step resets the slow note. */
  const [lastStep, setLastStep] = useState({ count: steps.length, at: elapsed });

  if (lastStep.count !== steps.length) {
    setLastStep({ count: steps.length, at: elapsed });
  }

  const quietFor = elapsed - lastStep.at;

  return (
    <section
      aria-label={akMT('reportModule.chat.progressLabel')}
      className="animate-rise-in motion-reduce:animate-none"
      data-test-thought
      data-test-progress-running
    >
      <span role="status" aria-live="polite" className="sr-only">
        {titles[current]}
      </span>

      <div className="flex min-h-7 items-center gap-2.5">
        <AiMark size={24} live />

        <div className="min-w-0 flex-1">
          <div aria-hidden className="relative h-6 text-lead leading-6 font-semibold">
            {titles.map((title, index) => (
              <span
                key={title}
                className={cn(
                  `
                    absolute top-0 left-0 max-w-full truncate whitespace-nowrap
                    transition-[opacity,transform] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]
                    motion-reduce:transition-none
                  `,
                  index === current
                    ? `
                      translate-y-0 animate-ai-text
                      bg-[linear-gradient(100deg,var(--color-neutral-950)_38%,var(--color-neutral-500)_50%,var(--color-neutral-950)_62%)]
                      bg-size-[250%_100%] bg-clip-text text-transparent opacity-100
                      motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-foreground
                    `
                    : index < current
                      ? '-translate-y-2.5 text-foreground opacity-0'
                      : 'translate-y-2.5 text-foreground opacity-0'
                )}
                data-test-status-text={index === current || undefined}
                data-shimmer={index === current || undefined}
              >
                {title}
              </span>
            ))}
          </div>
        </div>

        <span
          aria-hidden
          className="shrink-0 text-base leading-5 text-neutral-600 tabular-nums"
          data-test-progress-timer
        >
          {akMT('reportModule.chat.elapsed', { seconds: elapsed })}
        </span>

        {done.length > 0 && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            aria-label={
              open ? akMT('reportModule.chat.hideSteps') : akMT('reportModule.chat.showSteps')
            }
            title={open ? akMT('reportModule.chat.hideSteps') : akMT('reportModule.chat.showSteps')}
            className="
              flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full
              bg-transparent text-neutral-600
              hover:bg-neutral-100
              focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
            "
            onClick={() => setOpen(!open)}
          >
            <AkIcon
              name="lucide:chevron-down"
              className={cn('size-4 transition-transform duration-200', open && 'rotate-180')}
            />
          </button>
        )}
      </div>

      {reconnecting ? (
        <p
          role="status"
          className="m-0 ml-8.5 flex items-center gap-1.5 text-base leading-5.5 text-warning-strong"
          data-test-progress-reconnecting
        >
          <AkIcon name="material-symbols:sync-alt" className="size-4" />

          {akMT('reportModule.chat.reconnecting')}
        </p>
      ) : (
        quietFor >= SLOW_AFTER_SECONDS &&
        !stopping && (
          <p className="m-0 ml-8.5 text-base leading-5.5 text-neutral-600">
            {akMT('reportModule.chat.slow')}
          </p>
        )
      )}

      <div
        id={listId}
        hidden={!open || done.length === 0}
        className="mt-1.5 ml-2.75 border-l border-neutral-200 py-0.5 pl-5.5"
        data-test-progress-steps
      >
        {done.map((label) => (
          <p key={label} className="m-0 text-base leading-6.5 text-neutral-700">
            <TypedLine text={label} />
          </p>
        ))}
      </div>
    </section>
  );
}

/**
 * What Luna did before it answered, as one line above its reply. While it
 * works the run's own view stands in, as the design draws it.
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

  const hasSeconds = seconds !== null && seconds > 0;

  const label = stopped
    ? hasSeconds
      ? akMT('reportModule.chat.stoppedAfter', { seconds })
      : akMT('reportModule.chat.stoppedBriefly')
    : hasSeconds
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
