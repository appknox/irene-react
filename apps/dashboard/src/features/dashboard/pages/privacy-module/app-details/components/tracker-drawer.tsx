import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiTracker } from '@irene/api/services/privacy';

import { TrackerCategories } from './trackers-tab';

interface TrackerDrawerProps {
  tracker: ApiTracker | null;
  onClose: () => void;
}

/**
 * One tracker in full: what it is called, what it does, and how it was recognised.
 *
 * @param props.tracker - The tracker being read; nothing closes the panel.
 * @param props.onClose - Closes the panel.
 */
export function TrackerDrawer({ tracker, onClose }: Readonly<TrackerDrawerProps>) {
  return (
    <AkDrawer open={tracker !== null} onOpenChange={(open) => !open && onClose()}>
      <AkDrawerContent className="w-170.5" data-test-privacy-tracker-drawer>
        <AkDrawerHeader
          title={akMT('privacyModule.trackerDrawerHeader')}
          closeLabel={akMT('close')}
        />

        <AkDrawerBody noGutter>
          <div className="m-5.25 border border-neutral-100">
            <DrawerRow label={akMT('privacyModule.nameOfTracker')}>
              <AkTypography fontWeight="medium" data-test-privacy-tracker-drawer-name>
                {tracker?.name}
              </AkTypography>
            </DrawerRow>

            <AkDivider />

            <DrawerRow label={akMT('privacyModule.categories')}>
              <TrackerCategories categories={tracker?.categories ?? []} />
            </DrawerRow>

            <AkDivider />

            <DrawerRow label={akMT('privacyModule.codeSignature')}>
              <SignatureList signatures={tracker?.findings.code_signature ?? []} />
            </DrawerRow>

            <AkDivider />

            <DrawerRow label={akMT('privacyModule.networkSignature')}>
              <SignatureList signatures={tracker?.findings.network_signature ?? []} />
            </DrawerRow>
          </div>
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}

/**
 * One fact about the tracker, with its name beside it.
 *
 * @param props.label - What the fact is.
 * @param props.children - The fact.
 */
function DrawerRow({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="flex gap-15 px-5.25 py-3.5" data-test-privacy-tracker-drawer-row>
      <AkTypography color="textSecondary" className="min-w-40 shrink-0">
        {label}
      </AkTypography>

      <div className="flex min-w-0 flex-col gap-1">{children}</div>
    </div>
  );
}

/**
 * Where in the app the tracker was recognised, or that it was not.
 *
 * @param props.signatures - What matched.
 */
function SignatureList({ signatures }: Readonly<{ signatures: string[] }>) {
  if (signatures.length === 0) {
    return (
      <AkTypography color="textSecondary" className="capitalize">
        {akMT('unavailable')}
      </AkTypography>
    );
  }

  return signatures.map((signature) => (
    <AkTypography key={signature} fontWeight="medium" className="break-all">
      {signature}
    </AkTypography>
  ));
}
