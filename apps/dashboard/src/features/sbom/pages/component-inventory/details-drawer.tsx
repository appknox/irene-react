import { useState, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';
import XlsxIcon from '@irene/ui/svgs/xlsx-icon.svg?react';
import type { SbomInventoryComponent } from '@irene/api/services/sbom';

import { SbomComponentStatus } from '@/features/sbom/components/component-status';
import { inventoryTypeText } from '@/features/sbom/utils/inventory-labels';
import { SBOM_PAGE_SIZES } from '@/features/sbom/utils/list-params';
import { hasInventoryVersion, inventoryDisplayName } from '@/relations/sbom';

import { SbomInventoryDrawerApps } from './drawer-apps';
import { useOpenComponentInApp } from './use-open-component-in-app';

/** One field of the component: its label over its value. */
function Field({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="flex flex-col items-start gap-1">
      <AkTypography variant="body2" color="textSecondary">
        {label}
      </AkTypography>

      {children}
    </div>
  );
}

/** Props for the `Details` component. */
interface DetailsProps {
  component: SbomInventoryComponent;
  isExporting: boolean;
  onExport: (componentId: string) => void;
}

/** The fields of a component, without the versions it does not have, and the button that exports its apps. */
function Details({ component, isExporting, onExport }: Readonly<DetailsProps>) {
  return (
    <div className="flex flex-col gap-3.5 p-5.25">
      <div className="flex w-full items-start justify-between">
        <Field label={akMT('sbomModule.componentName')}>
          <AkTypography
            tag="span"
            className="
              inline-block max-w-76.5 rounded-sm bg-black px-1.75 py-1 font-mono wrap-break-word
              text-white
            "
            data-test-sbom-inventory-drawer-name
          >
            {inventoryDisplayName(component)}
          </AkTypography>
        </Field>

        <AkButton
          variant="outlined"
          color="neutral"
          loading={isExporting}
          leftIcon={<XlsxIcon aria-hidden className="h-[1.1875rem] w-3.5" />}
          onClick={() => onExport(component.id)}
          data-test-sbom-inventory-download
        >
          {akMT('sbomModule.componentInventory.downloadXlsx')}
        </AkButton>
      </div>

      <Field label={akMT('sbomModule.componentType')}>
        <AkTypography data-test-sbom-inventory-drawer-type>
          {inventoryTypeText(component)}
        </AkTypography>
      </Field>

      {hasInventoryVersion(component) && (
        <Field label={akMT('sbomModule.componentVersion')}>
          <AkTypography data-test-sbom-inventory-drawer-version>{component.version}</AkTypography>
        </Field>
      )}

      {component.latestVersion && (
        <Field label={akMT('sbomModule.latestVersion')}>
          <AkTypography data-test-sbom-inventory-drawer-latest-version>
            {component.latestVersion}
          </AkTypography>
        </Field>
      )}

      <Field label={akMT('status')}>
        <SbomComponentStatus component={component} />
      </Field>
    </div>
  );
}

/** Props for the `SbomInventoryDetailsDrawer` component. */
interface SbomInventoryDetailsDrawerProps {
  /** The component to describe; the drawer is open while there is one. */
  component: SbomInventoryComponent | null;
  /** Whether an export is running, whichever component it is of. */
  isExporting: boolean;
  onExport: (componentId: string) => void;
  onClose: () => void;
  /** Called once the drawer has closed and focus is to go back to the page. */
  onReturnFocus: () => void;
}

/**
 * One inventory component and the apps that hold it, in a drawer on the right.
 *
 * @param props.component - The component; `null` keeps the drawer closed.
 * @param props.isExporting - Disables the export button.
 * @param props.onExport - Called with the component's id when its export is asked for.
 * @param props.onClose - Called when the drawer asks to close.
 * @param props.onReturnFocus - Called when focus is to go back to the page.
 */
export function SbomInventoryDetailsDrawer({
  component,
  isExporting,
  onExport,
  onClose,
  onReturnFocus,
}: Readonly<SbomInventoryDetailsDrawerProps>) {
  const [limit, setLimit] = useState(SBOM_PAGE_SIZES[0]);
  const [shown, setShown] = useState({ asked: component, component, openings: 0 });
  const openComponentInApp = useOpenComponentInApp(component);

  /*
    The component stays drawn while the drawer slides out after `component`
    becomes null. The openings are counted so each lists its apps from the start.
  */
  if (shown.asked !== component) {
    setShown({
      asked: component,
      component: component ?? shown.component,
      openings: shown.openings + (component ? 1 : 0),
    });
  }

  return (
    <AkDrawer open={component !== null} onOpenChange={(open) => !open && onClose()}>
      <AkDrawerContent
        className="w-175"
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          /* The drawer has no trigger of its own to give focus back to. */
          event.preventDefault();
          onReturnFocus();
        }}
        data-test-sbom-inventory-drawer
      >
        <AkDrawerHeader
          title={akMT('sbomModule.componentInventory.detailsTitle')}
          closeLabel={akMT('close')}
        />

        {shown.component && (
          <AkDrawerBody noGutter>
            <Details component={shown.component} isExporting={isExporting} onExport={onExport} />

            <AkDivider color="dark" />

            <SbomInventoryDrawerApps
              key={shown.openings}
              componentId={shown.component.id}
              limit={limit}
              onLimitChange={setLimit}
              onOpenApp={(app, hasHistory) => void openComponentInApp(app, hasHistory)}
            />
          </AkDrawerBody>
        )}
      </AkDrawerContent>
    </AkDrawer>
  );
}
