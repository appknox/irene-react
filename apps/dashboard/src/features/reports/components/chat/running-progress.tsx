import { useEffect, useId, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { cn } from '@irene/ui/cn';

import { AiMark } from '@/features/reports/components/chat/ai-mark';
import { TypedLine } from '@/features/reports/components/chat/typed-line';

/**
 * Places a rotating step title: the current one shimmers in place, earlier ones have slid up and
 * out, later ones wait below.
 *
 * @param index - The title's position among the step titles.
 * @param current - The position of the title showing now.
 * @returns The title's position and motion classes.
 */
function _titleMotion(index: number, current: number) {
  if (index === current) {
    return cn(`
      translate-y-0 animate-ai-text
      bg-[linear-gradient(100deg,var(--color-neutral-950)_38%,var(--color-neutral-500)_50%,var(--color-neutral-950)_62%)]
      bg-size-[250%_100%] bg-clip-text text-transparent opacity-100
      motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-foreground
    `);
  }

  return index < current
    ? cn('-translate-y-2.5 text-foreground opacity-0')
    : cn('translate-y-2.5 text-foreground opacity-0');
}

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
export function RunningProgress({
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
                  _titleMotion(index, current)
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
          <AkIconButton
            aria-expanded={open}
            aria-controls={listId}
            aria-label={
              open ? akMT('reportModule.chat.hideSteps') : akMT('reportModule.chat.showSteps')
            }
            title={open ? akMT('reportModule.chat.hideSteps') : akMT('reportModule.chat.showSteps')}
            className="
              size-7 rounded-full p-0 text-neutral-600
              hover:bg-neutral-100
              focus-visible:ring-2 focus-visible:ring-primary
            "
            onClick={() => setOpen(!open)}
          >
            <AkIcon
              name="lucide:chevron-down"
              className={cn('size-4 transition-transform duration-200', open && 'rotate-180')}
            />
          </AkIconButton>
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
