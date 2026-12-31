import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDrawer, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';

/** Props for `SidePanel`. */
interface SidePanelProps {
  isOpen: boolean;
  title: string;
  isKept?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * A panel at the right of the screen. What it holds is mounted only while it
 * is open, so a token typed or a secret shown in it is gone once it closes.
 *
 * @param props.isOpen - Whether it is open.
 * @param props.title - Its heading.
 * @param props.isKept - Closes it only by a button, for what is shown once.
 * @param props.onClose - Called when it is closed.
 * @param props.children - Its body and its footer.
 */
export function SidePanel({ isOpen, title, isKept, onClose, children }: Readonly<SidePanelProps>) {
  const keep = (event: Event) => {
    if (isKept) {
      event.preventDefault();
    }
  };

  return (
    <AkDrawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AkDrawerContent
        className="w-130 max-w-full"
        aria-describedby={undefined}
        onEscapeKeyDown={keep}
        onInteractOutside={keep}
        data-test-rasp-integration-panel
      >
        <AkDrawerHeader title={title} closeLabel={akMT('close')} />

        {children}
      </AkDrawerContent>
    </AkDrawer>
  );
}
