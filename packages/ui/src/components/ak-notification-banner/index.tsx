import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';

import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { akNotificationBannerIconVariants } from '@irene/ui/ak-notification-banner/variants';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { IconName } from '@irene/ui/icons/sets';

/** One message the banner renders. */
export interface AkNotificationBannerMessage {
  id: string;
  icon: IconName;
  color: 'error' | 'success' | 'warning';
  message: ReactNode;
}

type AkNotificationBannerProps = Omit<ComponentProps<'div'>, 'children'> & {
  messages: AkNotificationBannerMessage[];
  onClose?: () => void;
  closeLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
};

interface BannerPagerProps {
  position: number;
  total: number;
  onStep: (direction: 'next' | 'previous') => void;
  previousLabel: string;
  nextLabel: string;
}

/**
 * The pager: the current position and the controls either side of it.
 *
 * @param props.position - The 1-based index of the message on screen.
 * @param props.total - How many messages there are.
 * @param props.onStep - Called with the direction stepped.
 * @param props.previousLabel - The previous button's accessible name.
 * @param props.nextLabel - The next button's accessible name.
 */
function BannerPager({
  position,
  total,
  onStep,
  previousLabel,
  nextLabel,
}: Readonly<BannerPagerProps>) {
  return (
    <div className="flex items-center">
      <AkIconButton
        size="small"
        variant="outlined"
        disabled={position === 1}
        onClick={() => onStep('previous')}
        aria-label={previousLabel}
        data-slot="notification-banner-previous"
      >
        <AkIcon name="material-symbols:arrow-left" className="size-4.5" />
      </AkIconButton>

      <div
        className="mx-2 rounded-sm border border-border px-2 py-0.5 whitespace-nowrap"
        data-slot="notification-banner-position"
      >
        <AkTypography fontWeight="medium">
          {position} / {total}
        </AkTypography>
      </div>

      <AkIconButton
        size="small"
        variant="outlined"
        disabled={position === total}
        onClick={() => onStep('next')}
        aria-label={nextLabel}
        data-slot="notification-banner-next"
      >
        <AkIcon name="material-symbols:arrow-right" className="size-4.5" />
      </AkIconButton>

      <div className="mr-2 ml-4 h-6 w-px bg-border" />
    </div>
  );
}

/**
 * A banner above a page that renders one message at a time.
 *
 * Messages share a single bar instead of stacking, so the bar's height is fixed
 * whatever it holds. The pager swaps the message text in place: the message
 * element is not keyed on the message id and runs no enter transition, so
 * stepping never remounts the bar or moves what sits below it.
 *
 * Calls `onClose` when `messages` empties, since an empty bar renders as a
 * border with no content. Without it the bar cannot be dismissed and no close
 * button is drawn.
 *
 * @param props.messages - The messages to render, in order.
 * @param props.onClose - Called when the banner should be unmounted. Omit for a bar that stays.
 * @param props.closeLabel - The close button's accessible name.
 * @param props.previousLabel - The previous button's accessible name.
 * @param props.nextLabel - The next button's accessible name.
 */
export function AkNotificationBanner({
  messages,
  onClose,
  closeLabel = 'Close',
  previousLabel = 'Previous',
  nextLabel = 'Next',
  className,
  ...rest
}: Readonly<AkNotificationBannerProps>) {
  const [index, setIndex] = useState(0);

  const total = messages.length;

  /* Nothing left to render, so the host is told to unmount the banner. */
  useEffect(() => {
    if (total === 0) {
      onClose?.();
    }
  }, [total, onClose]);

  /*
    `messages` is rebuilt as the page's queries resolve, so the current index can
    fall outside it. The position is derived from the current array on every
    render rather than synced to it, and clamps to the last message.
  */
  const position = Math.min(index, total - 1);
  const current = messages[position];

  if (!current) {
    return null;
  }

  const step = (to: 'next' | 'previous') => {
    setIndex(to === 'next' ? Math.min(position + 1, total - 1) : Math.max(position - 1, 0));
  };

  return (
    <div
      data-slot="notification-banner"
      className={cn(
        `
          flex h-11 w-full items-center justify-between border-b border-border bg-background
          shadow-19
        `,
        className
      )}
      {...rest}
    >
      <div className="flex h-full" data-slot="notification-banner-message">
        <div className={akNotificationBannerIconVariants({ color: current.color })}>
          <AkIcon name={current.icon} className="size-5" />
        </div>

        <AkTypography className="my-auto ml-2">{current.message}</AkTypography>
      </div>

      <div className="flex items-center">
        {total > 1 && (
          <BannerPager
            position={position + 1}
            total={total}
            onStep={step}
            previousLabel={previousLabel}
            nextLabel={nextLabel}
          />
        )}

        {onClose && (
          <AkIconButton
            size="small"
            onClick={onClose}
            aria-label={closeLabel}
            className="mr-2"
            data-slot="notification-banner-close"
          >
            <AkIcon name="material-symbols:close" className="size-4.5" />
          </AkIconButton>
        )}
      </div>
    </div>
  );
}
