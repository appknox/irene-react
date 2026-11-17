import { AkMenu, AkMenuContent, AkMenuItem, AkMenuSeparator, AkMenuTrigger } from '@irene/ui/ak-menu';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { akNotify } from '@irene/ui/notify';

interface MoreMenuProps {
  isChanged: boolean;
  isRefreshing: boolean;
  /** Left out where saved reports are off. */
  onSaveAsNew?: () => void;
  onRefresh: () => void;
  onDiscard: () => void;
  /** What only a saved report offers: pin, copy its link, delete. */
  saved?: {
    isPinned: boolean;
    onTogglePin: () => void;
    onDelete: () => void;
  };
}

/** Puts the page's address on the clipboard, or says to copy it from the address bar. */
const _copyLink = () => {
  navigator.clipboard
    .writeText(window.location.href)
    .then(() => akNotify.success(akMT('reportModule.view.linkCopied')))
    .catch(() => akNotify.error(akMT('reportModule.view.linkCopyFailed')));
};

/**
 * A report's other actions: save as new, refresh its data and discard
 * unsaved changes; a saved report adds pin or unpin, copy its link, and delete.
 *
 * @param props.isChanged - Whether there are unsaved changes to discard.
 * @param props.isRefreshing - Whether its data is being refreshed.
 * @param props.onSaveAsNew - Opens the save-as-new drawer.
 * @param props.onRefresh - Refreshes its data.
 * @param props.onDiscard - Discards unsaved changes.
 * @param props.saved - Pin, delete and the pinned state, for a saved report.
 */
export function MoreMenu(props: Readonly<MoreMenuProps>) {
  return (
    <>
      {/* Sets the menu apart from the report's main buttons. */}
      <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-neutral-300" data-test-report-actions-divider />

      <AkMenu>
      <AkMenuTrigger asChild>
        <AkIconButton
          aria-label={akMT('reportModule.view.moreActions')}
          className="
            size-9 rounded-sm border border-border-strong bg-background text-neutral-700
            hover:bg-neutral-100
          "
          data-test-report-more
        >
          <AkIcon name="material-symbols:more-horiz" />
        </AkIconButton>
      </AkMenuTrigger>

      {/* Focus is not handed back to the trigger: the drawer or rename field just opened keeps it. */}
      <AkMenuContent onCloseAutoFocus={(event) => event.preventDefault()}>
        {props.onSaveAsNew && (
          <AkMenuItem onSelect={props.onSaveAsNew}>
            <AkIcon name="material-symbols:content-copy-outline" />
            {akMT('reportModule.view.saveAsNewEllipsis')}
          </AkMenuItem>
        )}

        {props.saved && (
          <>
            <AkMenuItem onSelect={props.saved.onTogglePin}>
              <AkIcon
                name={props.saved.isPinned ? 'material-symbols:push-pin' : 'material-symbols:push-pin-outline'}
              />
              {props.saved.isPinned
                ? akMT('reportModule.savedReports.unpin')
                : akMT('reportModule.savedReports.pin')}
            </AkMenuItem>

            <AkMenuItem onSelect={_copyLink}>
              <AkIcon name="material-symbols:link" />
              {akMT('reportModule.view.copyLink')}
            </AkMenuItem>
          </>
        )}

        <AkMenuItem disabled={props.isRefreshing} onSelect={props.onRefresh}>
          <AkIcon name="material-symbols:refresh" />
          {akMT('reportModule.savedReports.refreshData')}
        </AkMenuItem>

        <AkMenuItem disabled={!props.isChanged} onSelect={props.onDiscard}>
          <AkIcon name="material-symbols:undo" />
          {akMT('reportModule.view.discardChanges')}
        </AkMenuItem>

        {props.saved && (
          <>
            <AkMenuSeparator />

            <AkMenuItem className="text-danger" onSelect={props.saved.onDelete}>
              <AkIcon name="material-symbols:delete-outline" />
              {akMT('reportModule.savedReports.deleteReport')}
            </AkMenuItem>
          </>
        )}
      </AkMenuContent>
      </AkMenu>
    </>
  );
}
