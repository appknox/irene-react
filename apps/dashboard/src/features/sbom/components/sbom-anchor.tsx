import type { ComponentProps, MouseEvent } from 'react';

/** Props for the `SbomAnchor` component. */
interface SbomAnchorProps extends ComponentProps<'a'> {
  /** Opens the target through the host, in place of the browser following the link. */
  onOpen: () => void;
}

/** Whether a click asks for the link to open where it is, rather than in a tab or window of its own. */
const isPlainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * A real link whose plain click is opened by whatever hosts the module, so a
 * modified click still opens a tab.
 *
 * @param props.href - Where the link goes.
 * @param props.onOpen - Called for a plain click.
 * @param props.onClick - Called for every click, such as by the menu the link is an item of.
 */
export function SbomAnchor({
  href,
  onOpen,
  onClick,
  children,
  ...props
}: Readonly<SbomAnchorProps>) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        if (isPlainClick(event)) {
          event.preventDefault();
          onOpen();
        }

        onClick?.(event);
      }}
    >
      {children}
    </a>
  );
}
