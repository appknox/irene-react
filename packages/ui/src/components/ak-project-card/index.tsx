import { Fragment, type ComponentProps, type ReactNode } from 'react';

import {
  CARD_SHELL,
  SCAN_ICON,
  type AkProjectCardScanState,
} from '@irene/ui/ak-project-card/helpers';

import { AkAppIcon } from '@irene/ui/ak-app-icon';
import { AkChip } from '@irene/ui/ak-chip';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

type AkProjectCardProps =
  ({ href: string } & ComponentProps<'a'>) | ({ href?: undefined } & ComponentProps<'div'>);

/**
 * One app in a card listing, built from the parts below.
 *
 * The card knows nothing of what it draws: a listing passes the text and the
 * marks, so the same card serves projects, store apps and whatever a later
 * migration lists. Given an `href` the whole card is a link, so the keyboard
 * reaches it as the pointer does; a control inside it must then stop the click
 * from following that link.
 *
 * @param props.href - Where the card leads. Without one it is a plain box.
 */
function AkProjectCard(props: Readonly<AkProjectCardProps>) {
  if (props.href === undefined) {
    const { className, children, ...rest } = props;

    return (
      <div className={cn(CARD_SHELL, className)} data-slot="project-card" {...rest}>
        {children}
      </div>
    );
  }

  const { href, className, children, ...rest } = props;

  return (
    <a
      href={href}
      className={cn(CARD_SHELL, 'hover:shadow-7', className)}
      data-slot="project-card"
      {...rest}
    >
      {children}
    </a>
  );
}

interface AkProjectCardHeaderProps {
  iconUrl?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  subtitleTitle?: string;
  action?: ReactNode;
  className?: string;
}

/**
 * The top of the card: the app's icon, what it is called and what it is
 * packaged as, with room for a control on the right.
 *
 * @param props.iconUrl - The app's icon; the placeholder mark is drawn without one.
 * @param props.title - What the app is called.
 * @param props.subtitle - What it is packaged as, read under the title.
 * @param props.subtitleTitle - What the subtitle reads on hover, where it is cut short.
 * @param props.action - A control on the right, such as a menu.
 */
function AkProjectCardHeader({
  iconUrl,
  title,
  subtitle,
  subtitleTitle,
  action,
  className,
}: Readonly<AkProjectCardHeaderProps>) {
  return (
    <header
      className={cn(
        `
          flex w-full items-center justify-between gap-2 border-b border-border bg-neutral-100
          px-4.5 py-3.5
        `,
        className
      )}
      data-slot="project-card-header"
    >
      <div className="flex w-[85%] min-w-0 items-center gap-1.75">
        <AkAppIcon src={iconUrl ?? ''} alt="" className="size-11 rounded-sm" />

        <div className="flex min-w-0 flex-col">
          <AkTypography variant="h5" data-test-ak-project-card-title>
            {title}
          </AkTypography>

          <AkTypography variant="body1" className="truncate" title={subtitleTitle}>
            {subtitle}
          </AkTypography>
        </div>
      </div>

      {action}
    </header>
  );
}

interface AkProjectCardSectionProps extends ComponentProps<'div'> {
  divided?: boolean;
}

/**
 * One band of the card, ruled off from the one above it.
 *
 * @param props.divided - Draws the rule. True by default; the band under the header passes false.
 */
function AkProjectCardSection({
  divided = true,
  className,
  ...props
}: Readonly<AkProjectCardSectionProps>) {
  return (
    <div
      className={cn('w-full', divided && 'border-t border-divider-strong', className)}
      data-slot="project-card-section"
      {...props}
    />
  );
}

/** A band holding one thing on the left and another on the right. */
function AkProjectCardRow({ className, ...props }: Readonly<AkProjectCardSectionProps>) {
  return (
    <AkProjectCardSection
      className={cn('flex items-center justify-between gap-2 px-4.5 py-2', className)}
      {...props}
    />
  );
}

interface AkProjectCardFieldProps {
  label: string;
  value?: string | number;
  isPending?: boolean;
  icon?: ReactNode;
  className?: string;
}

/**
 * One named value in a band, read as `Label - value`.
 *
 * A long value is cut short and read in full on hover, because the card is as
 * wide as the grid gives it and a version string has no length to rely on.
 *
 * @param props.label - What the value is.
 * @param props.value - The value itself.
 * @param props.isPending - Draws a placeholder in place of the value.
 * @param props.icon - A mark about the value, read ahead of the label, such as a warning.
 */
function AkProjectCardField({
  label,
  value,
  isPending = false,
  icon,
  className,
}: Readonly<AkProjectCardFieldProps>) {
  return (
    <div
      className={cn('flex min-w-0 items-center gap-1', className)}
      data-slot="project-card-field"
    >
      {icon}

      {isPending ? (
        <AkSkeleton variant="rectangular" width="100px" height="20px" />
      ) : (
        <Fragment>
          <AkTypography tag="span" variant="body1" color="textSecondary">
            {`${label} -`}
          </AkTypography>

          <AkTooltip title={`${label} - ${value ?? ''}`} arrow>
            <AkTypography tag="span" variant="h6" className="truncate">
              {value}
            </AkTypography>
          </AkTooltip>
        </Fragment>
      )}
    </div>
  );
}

interface AkProjectCardScanStatusProps {
  label: string;
  state: AkProjectCardScanState;
}

/**
 * How far one of the app's scans has got.
 *
 * @param props.label - Which scan it is.
 * @param props.state - Whether it is done, waiting, or asked for and not started.
 */
function AkProjectCardScanStatus({ label, state }: Readonly<AkProjectCardScanStatusProps>) {
  return (
    <span
      className="flex items-center gap-1"
      data-slot="project-card-scan-status"
      data-state={state}
      data-test-ak-project-card-scan={label}
    >
      <AkIcon name={SCAN_ICON[state]} className="size-4.75 text-success" />

      <AkTypography tag="span" variant="body2">
        {label}
      </AkTypography>
    </span>
  );
}

interface AkProjectCardTagsProps extends AkProjectCardSectionProps {
  label: string;
  tags: ReadonlyArray<{ id: string | number; name: string }>;
  emptyMessage: ReactNode;
}

/**
 * The tags on the app, which scroll sideways rather than wrap.
 *
 * @param props.label - What the row is called.
 * @param props.tags - The tags, already in the order they are read.
 * @param props.emptyMessage - What is read where the app carries none.
 */
function AkProjectCardTags({
  label,
  tags,
  emptyMessage,
  className,
  ...props
}: Readonly<AkProjectCardTagsProps>) {
  return (
    <AkProjectCardSection
      className={cn('flex items-center gap-2.5 p-3.5 whitespace-nowrap', className)}
      {...props}
    >
      <AkTypography tag="span" variant="subtitle2">
        {label}
      </AkTypography>

      <div className="flex min-h-6.5 items-center gap-1.75 overflow-x-auto">
        {tags.length > 0 ? (
          tags.map((tag) => (
            <AkChip
              key={tag.id}
              label={tag.name}
              variant="outlined"
              className="h-6.5 rounded-sm bg-neutral-100"
            />
          ))
        ) : (
          <AkTypography tag="span" variant="body2" data-test-ak-project-card-tags-empty>
            {emptyMessage}
          </AkTypography>
        )}
      </div>
    </AkProjectCardSection>
  );
}

export {
  AkProjectCard,
  AkProjectCardField,
  AkProjectCardHeader,
  AkProjectCardRow,
  AkProjectCardScanStatus,
  AkProjectCardSection,
  AkProjectCardTags,
};
