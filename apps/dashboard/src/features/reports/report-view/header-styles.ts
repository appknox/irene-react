import { cn } from '@irene/ui/cn';

/* How the header folds and opens as the page scrolls, as the design times it. */
export const FOLD_TRANSITION =
  'duration-320 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';

/**
 * The classes a report's title takes: large at the top of the page, smaller
 * once the header folds on scroll.
 */
export const REPORT_TITLE_CLASS = cn(
  'truncate leading-8 transition-[font-size,line-height]',
  FOLD_TRANSITION,
  `
    group-data-[collapsed=true]/report-header:text-xl
    group-data-[collapsed=true]/report-header:leading-6.5
  `
);
