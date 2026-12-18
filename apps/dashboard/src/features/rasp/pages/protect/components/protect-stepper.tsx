import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

/** The four steps of the protect flow, in order. */
const PROTECT_STEPS = ['binary', 'protections', 'responses', 'build'] as const;

/** One step of the protect flow, by its position. */
export type ProtectStep = 0 | 1 | 2 | 3;

/**
 * Where the flow is: each step named with what it asks for, the current one
 * marked for a screen reader, the done ones ticked.
 *
 * @param props.step - The current step.
 */
export function RaspProtectStepper({ step }: Readonly<{ step: ProtectStep }>) {
  return (
    <ol
      aria-label={akMT('rasp.apps.protect.steps')}
      className="
        grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4 rounded-lg border border-border
        bg-background p-4
      "
      data-test-rasp-protect-stepper
    >
      {PROTECT_STEPS.map((name, index) => (
        <li
          key={name}
          aria-current={index === step ? 'step' : undefined}
          className="flex items-start gap-3"
          data-test-rasp-protect-step={name}
        >
          <span
            aria-hidden
            className={cn(
              `
                flex size-7 shrink-0 items-center justify-center rounded-full border text-sm
                font-semibold
              `,
              index < step && 'border-success bg-success text-white',
              index === step && 'border-primary bg-primary text-white',
              index > step && 'border-border-strong text-foreground-muted'
            )}
          >
            {index < step ? <AkIcon name="material-symbols:check" className="size-4" /> : index + 1}
          </span>

          <span className="flex flex-col">
            <AkTypography
              tag="span"
              variant="body2"
              fontWeight={index === step ? 'bold' : 'medium'}
            >
              {akMT(`rasp.apps.protect.step.${name}.label`)}
            </AkTypography>

            <AkTypography tag="span" variant="body2" color="textSecondary">
              {akMT(`rasp.apps.protect.step.${name}.hint`)}
            </AkTypography>
          </span>
        </li>
      ))}
    </ol>
  );
}
