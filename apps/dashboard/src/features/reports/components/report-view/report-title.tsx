import type { ComponentProps } from 'react';
import { AkTypography } from '@irene/ui/ak-typography';

/**
 * A report's title at the top of its page: large while the header is open,
 * smaller once the header folds on scroll, and cut to one line either way.
 * Shared by the generated report's title and a saved report's name so the two
 * fold alike.
 *
 * @param props.children - The title.
 */
export function ReportTitle({
  children,
  ...props
}: Readonly<Omit<ComponentProps<typeof AkTypography>, 'variant' | 'tag' | 'color' | 'className'>>) {
  return (
    <AkTypography
      variant="h3"
      tag="h1"
      color="textPrimary"
      className="
        truncate leading-8 transition-[font-size,line-height] duration-320
        ease-[cubic-bezier(0.22,1,0.36,1)]
        group-data-[collapsed=true]/report-header:text-xl
        group-data-[collapsed=true]/report-header:leading-6.5
        motion-reduce:transition-none
      "
      {...props}
    >
      {children}
    </AkTypography>
  );
}
