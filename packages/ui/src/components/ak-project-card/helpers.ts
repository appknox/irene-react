import type { IconName } from '@irene/ui/icons/sets';

/** How far one scan of the app has got. */
export type AkProjectCardScanState = 'done' | 'pending' | 'requested';

/** The mark each scan state is read by. */
export const SCAN_ICON: Record<AkProjectCardScanState, IconName> = {
  done: 'material-symbols:check-circle',
  pending: 'material-symbols:circle-outline',
  requested: 'material-symbols:timer-outline',
};

/** The box every card is drawn in, whether or not it leads anywhere. */
export const CARD_SHELL = 'flex h-full flex-col rounded-xs border border-border bg-background';
