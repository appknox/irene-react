import type { ReactNode } from 'react';

/**
 * The column every RASP page lays out in, in the design's order: header, tab
 * row, page-level alerts, key figures, then panels.
 *
 * @param props.children - The page's parts, in that order.
 */
export function RaspPage({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <section className="flex flex-col gap-6 p-7" data-test-rasp-page>
      {children}
    </section>
  );
}
