import { Fragment } from 'react';

import {
  AkMenu,
  AkMenuContent,
  AkMenuItem,
  AkMenuSeparator,
  AkMenuTrigger,
} from '@irene/ui/ak-menu';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';

import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';

interface MoreMenuProps {
  isChanged: boolean;
  /** Left out where saved reports are off. */
  onSaveAsNew?: () => void;
  onDiscard: () => void;
  /** What only a saved report offers: pin, copy its link, delete. */
  saved?: {
    isPinned: boolean;
    onTogglePin: () => void;
    onDelete: () => void;
  };
}

/**
 * A report's other actions: save as new and discard unsaved changes; a saved report adds pin or unpin, copy its link, and delete.
 *
 * @param props.isChanged - Whether there are unsaved changes to discard.
 * @param props.onSaveAsNew - Opens the save-as-new drawer.
 * @param props.onDiscard - Discards unsaved changes.
 * @param props.saved - Pin, delete and the pinned state, for a saved report.
 */
export function MoreMenu(props: Readonly<MoreMenuProps>) {
  /* Copy link puts the page's address on the clipboard, or says to copy it from the address bar. */
  const { copy } = useCopyToClipboard({
    successMessage: akMT('reportModule.view.linkCopied'),
    errorMessage: akMT('reportModule.view.linkCopyFailed'),
  });

  return (
    <Fragment>
      {/* Sets the menu apart from the report's main buttons. */}
      <span
        aria-hidden="true"
        className="mx-1 h-6 w-px shrink-0 bg-neutral-300"
        data-test-report-actions-divider
      />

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
            <Fragment>
              <AkMenuItem onSelect={props.saved.onTogglePin}>
                <AkIcon
                  name={
                    props.saved.isPinned
                      ? 'material-symbols:push-pin'
                      : 'material-symbols:push-pin-outline'
                  }
                />
                {props.saved.isPinned
                  ? akMT('reportModule.savedReports.unpin')
                  : akMT('reportModule.savedReports.pin')}
              </AkMenuItem>

              <AkMenuItem onSelect={() => void copy(window.location.href)}>
                <AkIcon name="material-symbols:link" />
                {akMT('reportModule.view.copyLink')}
              </AkMenuItem>
            </Fragment>
          )}

          <AkMenuItem disabled={!props.isChanged} onSelect={props.onDiscard}>
            <AkIcon name="material-symbols:undo" />
            {akMT('reportModule.view.discardChanges')}
          </AkMenuItem>

          {props.saved && (
            <Fragment>
              <AkMenuSeparator />

              <AkMenuItem className="text-danger" onSelect={props.saved.onDelete}>
                <AkIcon name="material-symbols:delete-outline" />
                {akMT('reportModule.savedReports.deleteReport')}
              </AkMenuItem>
            </Fragment>
          )}
        </AkMenuContent>
      </AkMenu>
    </Fragment>
  );
}
