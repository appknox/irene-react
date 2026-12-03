import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { cn } from '@irene/ui/cn';
import type { IconName } from '@irene/ui/icons/sets';

import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';

/**
 * The small actions under a message, as the AI Elements `Actions` sit under one.
 *
 * They show when a pointer rests on the message (the parent is the `group/message`)
 * or when focus is inside them, so a keyboard reaches them, and always on a device
 * with no hover. Any message can carry them: the reader's now, Luna's later.
 *
 * @param props.label - Names the group for a screen reader.
 * @param props.children - The actions, as `MessageAction`s.
 * @param props.className - Placement.
 */
export function MessageActions({
  label,
  children,
  className,
}: Readonly<{ label: string; children: ReactNode; className?: string }>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        `
          flex items-center gap-0.5
          [@media(hover:hover)]:opacity-0
          group-hover/message:opacity-100
          group-focus-within/message:opacity-100
          focus-within:opacity-100
        `,
        className
      )}
      data-test-message-actions
    >
      {children}
    </div>
  );
}

interface MessageActionProps {
  label: string;
  icon: IconName;
  onClick: () => void;
}

/**
 * One action: an icon button with a tooltip and an accessible name.
 *
 * @param props.label - What it does, as the tooltip and the accessible name.
 * @param props.icon - Its icon.
 * @param props.onClick - Runs it.
 */
export function MessageAction({ label, icon, onClick }: Readonly<MessageActionProps>) {
  return (
    <AkTooltip title={label}>
      <AkIconButton
        size="small"
        aria-label={label}
        onClick={onClick}
        className="p-1 text-foreground-muted hover:text-foreground [&_svg]:size-3.5"
      >
        <AkIcon name={icon} />
      </AkIconButton>
    </AkTooltip>
  );
}

/**
 * Copies a message's text, saying "Copied" for a moment by changing its icon and name.
 *
 * @param props.text - What to copy.
 */
export function CopyAction({ text }: Readonly<{ text: string }>) {
  const { copy, isCopied } = useCopyToClipboard({ successMessage: null });

  return (
    <MessageAction
      label={
        isCopied ? akMT('reportModule.chat.actions.copied') : akMT('reportModule.chat.actions.copy')
      }
      icon={isCopied ? 'material-symbols:check' : 'material-symbols:content-copy-outline'}
      onClick={() => void copy(text)}
    />
  );
}
