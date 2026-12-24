import { Fragment, useCallback, type ComponentProps, type ReactNode } from 'react';
import { StickToBottom, useStickToBottomContext } from 'use-stick-to-bottom';

import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { cn } from '@irene/ui/cn';

type AkConversationProps = ComponentProps<typeof StickToBottom>;

/**
 * A scrolling log of messages that follows its newest one.
 *
 * Adapted from the AI Elements `conversation` component (shadcn registry,
 * `use-stick-to-bottom`): it stays at the bottom while the content grows, and
 * stops following once the reader scrolls up.
 */
function AkConversation({ className, ...props }: AkConversationProps) {
  return (
    <StickToBottom
      className={cn('relative flex-1 overflow-y-hidden', className)}
      initial="smooth"
      resize="smooth"
      role="log"
      {...props}
    />
  );
}

type AkConversationContentProps = ComponentProps<typeof StickToBottom.Content>;

/** The messages themselves, laid out in a column. */
function AkConversationContent({ className, ...props }: AkConversationContentProps) {
  return <StickToBottom.Content className={cn('flex flex-col gap-8 p-4', className)} {...props} />;
}

type AkConversationEmptyStateProps = Omit<ComponentProps<'div'>, 'title'> & {
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
};

/**
 * What stands in for the messages before there are any. Children replace the
 * default title, description and icon.
 */
function AkConversationEmptyState({
  className,
  title,
  description,
  icon,
  children,
  ...props
}: AkConversationEmptyStateProps) {
  return (
    <div
      className={cn(
        'flex size-full flex-col items-center justify-center gap-3 p-8 text-center',
        className
      )}
      {...props}
    >
      {children ?? (
        <Fragment>
          {icon && <div className="text-foreground-muted">{icon}</div>}

          <div className="flex flex-col gap-1">
            {title && <h3 className="text-base font-medium">{title}</h3>}

            {description && <p className="text-sm text-foreground-muted">{description}</p>}
          </div>
        </Fragment>
      )}
    </div>
  );
}

/**
 * A button that brings the reader back to the newest message, shown only while
 * they are scrolled away from it.
 *
 * @param props.aria-label - What the button is called; required, since it is only an icon.
 */
function AkConversationScrollButton({
  className,
  ...props
}: Omit<ComponentProps<typeof AkIconButton>, 'onClick' | 'children'> & { 'aria-label': string }) {
  const { isAtBottom, scrollToBottom } = useStickToBottomContext();
  const onClick = useCallback(() => void scrollToBottom(), [scrollToBottom]);

  if (isAtBottom) {
    return null;
  }

  return (
    <AkIconButton
      variant="outlined"
      className={cn(
        `
          absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border-border-strong
          bg-background shadow-md
          hover:bg-background hover:shadow-lg
          focus-visible:bg-background
        `,
        className
      )}
      onClick={onClick}
      {...props}
    >
      <AkIcon name="material-symbols:arrow-downward" />
    </AkIconButton>
  );
}

export {
  AkConversation,
  AkConversationContent,
  AkConversationEmptyState,
  AkConversationScrollButton,
};
