import { cn } from '@irene/ui/cn';

/**
 * The dot beside something whose findings have changed since the reader last looked.
 *
 * It is drawn whether or not there is anything new — grey when there is not —
 * so a row does not shift sideways the moment it is read.
 *
 * @param props.isUnread - Whether there is something new here.
 * @param props.className - Spacing for where it sits.
 */
export function UnreadMark({
  isUnread,
  className,
}: Readonly<{ isUnread?: boolean; className?: string }>) {
  return (
    <span
      className={cn(
        'size-2.5 shrink-0 rounded-full',
        isUnread ? 'bg-success' : 'bg-divider-strong',
        className
      )}
      data-test-privacy-unread-mark={isUnread ? 'unread' : 'read'}
    />
  );
}
