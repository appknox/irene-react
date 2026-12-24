import type { ReactNode } from 'react';
import { cn } from '@irene/ui/cn';

/**
 * The lines of the levels above a row, one column each.
 *
 * @param props.guides - Whether each level has a sibling still to come.
 */
export function SbomTreeGuides({ guides }: Readonly<{ guides: boolean[] }>) {
  return guides.map((hasLine, level) => (
    <span key={level} className="relative h-8.5 w-5" aria-hidden>
      <span
        className={cn('absolute -top-4.25 left-0 h-8.5 border-border', hasLine && 'border-l')}
        data-test-sbom-tree-guide={hasLine}
      />
    </span>
  ));
}

/**
 * The lines left of a row: one column per level above it, and the elbow that
 * joins the row to the line of its own level.
 *
 * @param props.guides - Whether each level above has a sibling still to come.
 * @param props.children - Drawn on the elbow, which is where the expander sits.
 */
export function SbomTreeConnectors({
  guides,
  children,
}: Readonly<{ guides: boolean[]; children?: ReactNode }>) {
  return (
    <div className="flex shrink-0 items-center self-stretch">
      <SbomTreeGuides guides={guides} />

      <span className="relative h-8.5 w-5">
        <span
          className="absolute -top-4.25 left-0 h-8.5 w-5 border-b border-l border-border"
          aria-hidden
        />

        {children}
      </span>
    </div>
  );
}
