import { cn } from '@irene/ui/cn';

/** The panel of the report's popovers (Selected columns, Advanced filters), as the design draws them. */
export const POPOVER_CLASS = cn(
  `
    flex max-h-[min(calc(100vh-16px),var(--radix-popover-content-available-height))]
    max-w-[calc(100vw-16px)]
  `,
  'flex-col overflow-hidden p-0',
  'border-[#e3e3e3] bg-background shadow-[0_12px_32px_rgba(0,0,0,0.16),0_2px_8px_rgba(0,0,0,0.06)]'
);
