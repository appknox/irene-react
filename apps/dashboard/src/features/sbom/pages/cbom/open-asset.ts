import { requestHostNavigation } from '@irene/ember-bridge/host-navigation';

/** What is read of the click or the key that opens a row. */
interface OpeningEvent {
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  preventDefault(): void;
}

/** Where the page is that was opened from the list, until the list is back. */
let openedAddress: string | undefined;

/**
 * Opens the page of the asset whose row was acted on.
 *
 * The host opens it in place. With a key held it goes to a tab of its own, as a link does.
 *
 * @param address - Where the page of the asset is.
 * @param event - The click or the key press on the row.
 */
export function openAsset(address: string, event: OpeningEvent) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    window.open(address, '_blank', 'noopener');

    return;
  }

  if (requestHostNavigation(address)) {
    openedAddress = address;
    event.preventDefault();
  }
}

/**
 * Gives the focus back to the row that was opened, so that a reader who returns goes on from
 * there instead of from the top.
 *
 * @param list - What the rows are in, as it comes on the page.
 */
export function returnToOpenedRow(list: HTMLElement | null) {
  if (!list || openedAddress === undefined) {
    return;
  }

  const address = openedAddress;
  openedAddress = undefined;

  const name = [...list.querySelectorAll<HTMLElement>('[data-asset-address]')].find(
    (candidate) => candidate.dataset.assetAddress === address
  );

  name?.closest('tr')?.focus();
}
