import type { ReactNode } from 'react';
import { cn } from '@irene/ui/cn';

type PolicySectionProps = {
  heading: ReactNode;
  overridden: boolean;
  contentClassName?: string;
  children: ReactNode;
};

/**
 * One section of a finding's page: a heading band that stays in view under the
 * page's header while its content scrolls, and the content framed beneath it.
 * The band sticks at `--policy-details-header-height`, which the page sets
 * from the header's measured height.
 *
 * An overridden finding turns the heading band white and tints the content
 * `neutral-100`, both through `data-overridden`.
 *
 * @param props.heading - The section's heading.
 * @param props.overridden - Whether the finding has been overridden.
 * @param props.contentClassName - Classes for the framed content.
 * @param props.children - The content.
 */
export function PolicySection({
  heading,
  overridden,
  contentClassName,
  children,
}: Readonly<PolicySectionProps>) {
  return (
    <section className="mb-3.5 flex w-full flex-col bg-background">
      <div
        className="
          sticky top-(--policy-details-header-height) z-1 w-full border border-border bg-neutral-100
          px-3.5 py-5.25
          data-overridden:bg-background
        "
        data-overridden={overridden || undefined}
      >
        {heading}
      </div>

      <div
        className={cn(
          'w-full border-x border-b border-border wrap-anywhere data-overridden:bg-neutral-100',
          contentClassName
        )}
        data-overridden={overridden || undefined}
      >
        {children}
      </div>
    </section>
  );
}
