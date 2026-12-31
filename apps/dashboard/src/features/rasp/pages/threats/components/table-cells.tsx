import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkSkeleton } from '@irene/ui/ak-skeleton';

/** The placeholder of a severity or a response. */
export const PillPlaceholder = () => <AkSkeleton className="h-5.5 w-15 rounded-full" />;

/** The placeholder of a row's Details button. */
export const DetailsPlaceholder = () => <AkSkeleton variant="circular" className="size-6" />;

/** Opens a row's drawer, for a person who reaches the row by its controls. */
export function DetailsButton({
  label,
  onClick,
}: Readonly<{ label: string; onClick: () => void }>) {
  return (
    <AkIconButton
      size="small"
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <AkIcon name="material-symbols:chevron-right" className="size-5" />
    </AkIconButton>
  );
}

/** One line of text that is cut rather than wrapped, in full on its title. */
export const CutText = ({ text, mono }: Readonly<{ text: string | null; mono?: boolean }>) => (
  <span className={mono ? 'block truncate font-mono' : 'block truncate'} title={text ?? undefined}>
    {text ?? akMT('rasp.common.none')}
  </span>
);

/** A device's model with its OS under it. */
export const DeviceText = ({
  model,
  os,
}: Readonly<{ model: string | null; os: string | null }>) => (
  <span className="flex min-w-0 flex-col">
    <CutText text={model} />
    {os && <span className="truncate text-sm text-foreground-muted">{os}</span>}
  </span>
);
