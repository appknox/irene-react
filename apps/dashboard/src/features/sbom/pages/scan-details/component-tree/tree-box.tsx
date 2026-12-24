import type { ReactNode, Ref } from 'react';

import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

/** Props for the `SbomTreeBox` component. */
interface SbomTreeBoxProps {
  ref: Ref<HTMLDivElement>;
  packageName: string;
  canScrollUp: boolean;
  canScrollDown: boolean;
  children: ReactNode;
}

/**
 * The bordered box the tree scrolls in, under the package's name. An edge
 * fades while there is more beyond it.
 */
export function SbomTreeBox({
  ref,
  packageName,
  canScrollUp,
  canScrollDown,
  children,
}: Readonly<SbomTreeBoxProps>) {
  return (
    <div className="relative w-full">
      <div
        ref={ref}
        className="max-h-[66vh] overflow-auto rounded-b-xs border border-border bg-background"
        data-test-sbom-tree
      >
        <div className="min-w-max">
          <div
            className="mb-3.75 flex items-center gap-1.75 bg-neutral-100 px-2.5 py-1"
            data-test-sbom-tree-header
          >
            <AkIcon name="material-symbols:arrow-drop-down" className="size-6 text-secondary" />

            <span className="w-1.25 border-t border-border" aria-hidden />

            <AkTypography variant="h6" className="font-mono">
              {packageName}
            </AkTypography>
          </div>

          {children}
        </div>
      </div>

      <div
        className={cn(
          `
            pointer-events-none absolute inset-x-0 top-0 h-2 bg-linear-to-b from-scroll-indicator
            to-transparent opacity-0 transition-opacity
          `,
          canScrollUp && 'opacity-100'
        )}
        aria-hidden
      />

      <div
        className={cn(
          `
            pointer-events-none absolute inset-x-0 bottom-0 h-2 bg-linear-to-t from-scroll-indicator
            to-transparent opacity-0 transition-opacity
          `,
          canScrollDown && 'opacity-100'
        )}
        aria-hidden
      />
    </div>
  );
}
