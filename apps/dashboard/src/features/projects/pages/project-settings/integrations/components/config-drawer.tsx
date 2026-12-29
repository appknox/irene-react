import { Fragment, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';

interface IntegrationConfigDrawerProps {
  title: string;
  open: boolean;
  onClose: () => void;
  onSave: () => void;
  isSaving?: boolean;
  showDeleteButton?: boolean;
  noFooter?: boolean;
  children: ReactNode;
}

/**
 * The panel one integration is configured in.
 *
 * The footer offers Delete on its own once an integration is configured and the
 * panel is only reading it back, and Save with Cancel while something is being
 * chosen. `noFooter` drops it entirely, for a step that carries its own
 * controls, such as a confirmation.
 *
 * @param props.title - What the panel is called.
 * @param props.open - Whether the panel is open.
 * @param props.onClose - Closes the panel.
 * @param props.onSave - Called by whichever control the footer offers.
 * @param props.isSaving - Whether the save is in flight.
 * @param props.showDeleteButton - Offers Delete in place of Save and Cancel.
 * @param props.noFooter - Drops the footer, for a step with its own controls.
 * @param props.children - What the panel holds.
 */
export function IntegrationConfigDrawer({
  title,
  open,
  onClose,
  onSave,
  isSaving,
  showDeleteButton,
  noFooter,
  children,
}: Readonly<IntegrationConfigDrawerProps>) {
  return (
    <AkDrawer open={open} onOpenChange={(next) => !next && onClose()}>
      <AkDrawerContent aria-describedby={undefined} data-test-integration-config-drawer>
        <AkDrawerHeader title={title} closeLabel={akMT('close')} />

        <AkDrawerBody noGutter className="p-3.5">
          <div
            className="
              flex w-full max-w-87.5 flex-col gap-5.25 rounded-xs border border-border p-3.5
            "
            data-test-integration-config-drawer-content
          >
            {children}
          </div>
        </AkDrawerBody>

        {!noFooter && (
          <div className="sticky bottom-0 flex w-full gap-2.5 bg-background px-5.25 py-3.5 shadow-4">
            {showDeleteButton ? (
              <AkButton
                variant="outlined"
                onClick={onSave}
                data-test-integration-config-drawer-delete-button
              >
                {akMT('delete')}
              </AkButton>
            ) : (
              <Fragment>
                <AkButton
                  disabled={isSaving}
                  loading={isSaving}
                  onClick={onSave}
                  data-test-integration-config-drawer-save-button
                >
                  {akMT('save')}
                </AkButton>

                <AkButton
                  variant="outlined"
                  color="neutral"
                  onClick={onClose}
                  data-test-integration-config-drawer-cancel-button
                >
                  {akMT('cancel')}
                </AkButton>
              </Fragment>
            )}
          </div>
        )}
      </AkDrawerContent>
    </AkDrawer>
  );
}
