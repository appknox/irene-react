import { memo, type ComponentProps } from 'react';
import { Streamdown, type Components } from 'streamdown';

import { cn } from '@irene/ui/cn';

/**
 * What an answer may hold: paragraphs, emphasis, lists, small tables and inline
 * code. Anything else the model writes (headings, links, images, raw HTML) is
 * dropped and only its text kept, since the text comes from a model, not from us.
 */
const ALLOWED_ELEMENTS = [
  'p',
  'br',
  'strong',
  'em',
  'del',
  'code',
  'ul',
  'ol',
  'li',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
] as const;

/** An element's props without the syntax tree node Streamdown adds, which is no DOM attribute. */
function plain<P extends { node?: unknown }>(props: P): Omit<P, 'node'> {
  const rest = { ...props };

  delete rest.node;

  return rest;
}

/** Each allowed element in the design system's type and spacing. */
const COMPONENTS: Components = {
  p: (props) => <p {...plain(props)} className={cn('m-0 leading-snug', props.className)} />,
  strong: (props) => <strong {...plain(props)} className={cn('font-semibold', props.className)} />,
  code: (props) => (
    <code
      {...plain(props)}
      className={cn('rounded-sm bg-muted px-1 py-0.5 text-sm', props.className)}
    />
  ),
  ul: (props) => (
    <ul
      {...plain(props)}
      className={cn('m-0 flex list-disc flex-col gap-1 pl-5', props.className)}
    />
  ),
  ol: (props) => (
    <ol
      {...plain(props)}
      className={cn('m-0 flex list-decimal flex-col gap-1 pl-5', props.className)}
    />
  ),
  li: (props) => <li {...plain(props)} className={cn('leading-snug', props.className)} />,
  table: (props) => (
    <div className="w-full overflow-x-auto rounded-md border border-border">
      <table {...plain(props)} className={cn('w-full border-collapse text-sm', props.className)} />
    </div>
  ),
  th: (props) => (
    <th
      {...plain(props)}
      className={cn(
        'border-b border-border bg-muted px-3 py-1.5 text-left font-medium whitespace-nowrap',
        props.className
      )}
    />
  ),
  td: (props) => (
    <td
      {...plain(props)}
      className={cn(
        'border-b border-border px-3 py-1.5 [tr:last-child_&]:border-b-0',
        props.className
      )}
    />
  ),
};

type AkMessageResponseProps = Omit<
  ComponentProps<typeof Streamdown>,
  'allowedElements' | 'skipHtml' | 'unwrapDisallowed' | 'components' | 'controls'
>;

/**
 * An assistant's answer written in Markdown: bold figures, short lists and
 * small tables, rendered as it streams in.
 *
 * Adapted from the AI Elements `message` component's `MessageResponse` (shadcn
 * registry, Streamdown), with the elements narrowed to what an answer needs and
 * the table controls left out.
 */
function AkMessageResponseBase({ className, ...props }: AkMessageResponseProps) {
  return (
    <Streamdown
      className={cn(
        'flex flex-col gap-4 text-base wrap-break-word [&>*:first-child]:mt-0 [&>*:last-child]:mb-0',
        className
      )}
      allowedElements={ALLOWED_ELEMENTS}
      unwrapDisallowed
      skipHtml
      controls={false}
      components={COMPONENTS}
      {...props}
    />
  );
}

/** Re-renders only when the text changes, as a long conversation re-renders often. */
export const AkMessageResponse = memo(
  AkMessageResponseBase,
  (previous, next) => previous.children === next.children
);
