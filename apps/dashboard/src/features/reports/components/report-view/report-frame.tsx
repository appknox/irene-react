import type { ComponentProps } from 'react';

/**
 * The centred column a report's body sits in, below its header, shared by the
 * loaded body and its loading skeleton so the two line up.
 *
 * @param props.children - The body: the card with the toolbar and table, and any charts.
 */
export function ReportFrame(props: Readonly<ComponentProps<'div'>>) {
  return <div className="mx-auto w-full max-w-336 px-8 pt-6 pb-10" {...props} />;
}
