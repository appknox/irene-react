import type { ReactNode } from 'react';
import { AkTypography } from '@irene/ui/ak-typography';

interface DetailSectionProps {
  title: string;
  children: ReactNode;
}

/**
 * One boxed group in the drawer, under a strip that names it.
 *
 * @param props.title - What the group is about.
 */
export function DetailSection({ title, children }: Readonly<DetailSectionProps>) {
  return (
    <section
      className="overflow-hidden rounded-xs border border-border bg-background"
      data-test-cbom-detail-section
    >
      <AkTypography
        tag="h3"
        variant="subtitle1"
        fontWeight="medium"
        className="bg-neutral-100 px-3.5 py-1.75"
      >
        {title}
      </AkTypography>

      {children}
    </section>
  );
}

/** Holds a group's rows, each of which draws the rule under it. */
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
    <div
      className="flex flex-wrap border-b border-divider py-3.5 last:border-b-0"
      data-test-cbom-detail-row
    >
      <AkTypography tag="dt" color="textSecondary" className="w-full sm:w-4/12">
        {label}
      </AkTypography>

      <AkTypography tag="dd" fontWeight="medium" className="w-full break-words sm:w-8/12">
        {children}
      </AkTypography>
    </div>
  );
}
