import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkModal, AkModalBody, AkModalContent, AkModalHeader } from '@irene/ui/ak-modal';
import { AkTypography } from '@irene/ui/ak-typography';
import FileNotFound from '@irene/ui/svgs/file-not-found.svg?react';

/**
 * Tells the user an app has never been scanned, which is why its row has no
 * scan to open.
 *
 * @param props.onClose - Called when the modal asks to close, from its close control, the escape key or "Ok".
 */
export function SbomNoScanModal({ onClose }: Readonly<{ onClose: () => void }>) {
  return (
    <AkModal open onOpenChange={(open) => !open && onClose()}>
      <AkModalContent aria-describedby={undefined} data-test-sbom-apps-no-scan>
        <AkModalHeader title={akMT('sbomModule.neverInitiated')} closeLabel={akMT('close')} />

        <AkModalBody noGutter className="flex flex-col">
          <div className="flex w-full justify-center pt-3.5" data-test-sbom-apps-no-scan-svg>
            <FileNotFound aria-hidden />
          </div>

          <AkDivider className="my-3.5" />

          <div className="flex flex-col gap-0.88 px-3.5 pb-3.5">
            <AkTypography color="textSecondary" data-test-sbom-apps-no-scan-description>
              {akMT('sbomModule.noScanAlertDescription')}
            </AkTypography>

            <AkButton
              className="my-3.5 self-start"
              onClick={onClose}
              data-test-sbom-apps-no-scan-ok
            >
              {akMT('ok')}
            </AkButton>
          </div>
        </AkModalBody>
      </AkModalContent>
    </AkModal>
  );
}
