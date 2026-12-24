import type { ComponentProps } from 'react';

import { cn } from '@irene/ui/cn';
import type { ReachabilityTone } from '@/features/sbom/utils/reachability';

const DOT_COLOR = {
  reachable: 'bg-danger',
  potential: 'bg-warning',
  inconclusive: 'bg-neutral-600',
  'no-path': 'bg-success',
  unsupported: 'bg-neutral-400',
} as const satisfies Record<ReachabilityTone, string>;

/** Props for the `SbomReachabilityPill` component. */
interface SbomReachabilityPillProps extends ComponentProps<'span'> {
  label: string;
  tone: ReachabilityTone;
}

/**
 * A verdict as a bordered capsule with a dot in the verdict's colour.
 *
 * Further props reach the element, so a tooltip can use it as its trigger.
 *
 * @param props.label - What the capsule says.
 * @param props.tone - The verdict family, which colours the dot.
 */
export function SbomReachabilityPill({
  label,
  tone,
  className,
  ...props
}: Readonly<SbomReachabilityPillProps>) {
  return (
    <span
      className={cn(
        `
          inline-flex items-center gap-1.75 rounded-full border border-border bg-background px-2.75
          py-0.5 leading-normal whitespace-nowrap text-foreground
        `,
        className
      )}
      data-test-sbom-reachability-pill={tone}
      {...props}
    >
      <i aria-hidden className={cn('size-2 shrink-0 rounded-full', DOT_COLOR[tone])} />

      {label}
    </span>
  );
}
