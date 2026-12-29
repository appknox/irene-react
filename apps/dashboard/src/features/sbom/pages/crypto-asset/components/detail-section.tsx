import { useId, type ReactNode } from 'react';
import { AkTypography } from '@irene/ui/ak-typography';

interface DetailSectionProps {
  title: string;
  rating?: ReactNode;
  children: ReactNode;
}

/**
 * One boxed part of the page, under a strip that names it.
 *
 * @param props.title - What the part is about.
 * @param props.rating - What the asset is rated, beside the title.
 */
export function DetailSection({ title, rating, children }: Readonly<DetailSectionProps>) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="overflow-hidden rounded-xs border border-border bg-background"
      data-test-crypto-asset-section
    >
      <div className="flex flex-wrap items-center gap-2.25 bg-neutral-100 px-3.5 py-2">
        <AkTypography id={titleId} tag="h2" variant="h6">
          {title}
        </AkTypography>

        {rating}
      </div>

      {children}
    </section>
  );
}

interface DetailHeadingProps {
  children: ReactNode;
}

/** Names one part of what a section holds. */
export function DetailHeading({ children }: Readonly<DetailHeadingProps>) {
  return (
    <AkTypography tag="h3" variant="subtitle2">
      {children}
    </AkTypography>
  );
}

/** Holds a section's rows, each of which draws the rule under it. */
export function DetailList({ children }: Readonly<{ children: ReactNode }>) {
  return <dl className="px-3.5">{children}</dl>;
}

interface DetailRowProps {
  label: string;
  children: ReactNode;
}

/**
 * A label and what it is for this asset. A row with nothing to state is left out.
 *
 * @param props.label - What is stated.
 * @param props.children - Its value; an empty string or null leaves the row out.
 */
export function DetailRow({ label, children }: Readonly<DetailRowProps>) {
  if (children === '' || children === null) {
    return null;
  }

  return (
    <div className="flex flex-wrap border-b border-divider py-2.25 last:border-b-0">
      <AkTypography tag="dt" color="textSecondary" className="w-full sm:w-40">
        {label}
      </AkTypography>

      <AkTypography tag="dd" fontWeight="medium" breakWord className="flex-1">
        {children}
      </AkTypography>
    </div>
  );
}
