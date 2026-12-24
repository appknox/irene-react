import { Fragment, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkLink } from '@irene/ui/ak-link';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomComponent } from '@irene/api/services/sbom';

import {
  aiFamily,
  evidenceLocations,
  hasFoundLocations,
  primaryEvidenceLocation,
  primaryLink,
} from '@/relations/sbom';

import { aiPurposeText, aiTypeText } from '@/features/sbom/utils/ai-labels';
import { isWebUrl } from '@/features/sbom/utils/web-url';

/* irene keeps the first four locations on screen and hides the rest. */
const VISIBLE_LOCATIONS = 4;

/** A location under the first one, in line with the values. */
function LocationRow({ location }: Readonly<{ location: string }>) {
  return (
    <div className="flex w-full pb-3.5" data-test-sbom-ai-bom-drawer-location>
      <span className="w-4/12" />

      <AkTypography fontWeight="medium" className="w-8/12 break-all">
        {location}
      </AkTypography>
    </div>
  );
}

/** Locations 2 to 4, and the rest behind "Show More". */
function MoreLocations({
  locations,
  isExpanded,
  onToggle,
}: Readonly<{ locations: string[]; isExpanded: boolean; onToggle: () => void }>) {
  const shown = isExpanded ? locations.slice(1) : locations.slice(1, VISIBLE_LOCATIONS);

  return (
    <Fragment>
      {shown.map((location, index) => (
        <LocationRow key={`${index}-${location}`} location={location} />
      ))}

      {locations.length > VISIBLE_LOCATIONS && (
        <div className="flex w-full pb-3.5">
          <span className="w-4/12" />

          <div className="w-8/12">
            <button
              type="button"
              className="cursor-pointer text-md text-primary underline"
              aria-expanded={isExpanded}
              onClick={onToggle}
              data-test-sbom-ai-bom-drawer-toggle
            >
              {isExpanded ? akMT('showLess') : akMT('showMore')}
            </button>
          </div>
        </div>
      )}
    </Fragment>
  );
}

/** A field's value; the reference link is one only for a web address, since the scanned app supplies it. */
function FieldValue({ value, isLink }: Readonly<{ value: string; isLink?: boolean }>) {
  if (isLink && isWebUrl(value)) {
    return (
      <AkLink
        href={value}
        target="_blank"
        rel="noopener noreferrer"
        color="textPrimary"
        className="w-8/12 font-medium break-all"
      >
        {value}
      </AkLink>
    );
  }

  return (
    <AkTypography fontWeight="medium" className="w-8/12 break-all">
      {value}
    </AkTypography>
  );
}

/** The fields of a component, without those it has no value for. */
function drawerFields(component: SbomComponent) {
  const link = primaryLink(component);
  const family = aiFamily(component);

  const fields = [
    { label: akMT('sbomModule.componentType'), value: aiTypeText(component) },
    {
      label: akMT('sbomModule.foundInLocations'),
      value: hasFoundLocations(component) ? primaryEvidenceLocation(component) : null,
      hasMore: evidenceLocations(component).length > 1,
    },
    {
      label: akMT('sbomModule.referenceLink'),
      value: link && link !== '-' ? link : null,
      isLink: true,
    },
    { label: akMT('sbomModule.aiFamilyColumn'), value: family === '-' ? null : family },
    { label: akMT('sbomModule.aiPurposeColumn'), value: aiPurposeText(component) || null },
    { label: akMT('sbomModule.aiAssociatedModel'), value: component.aiAssociatedModelPath || null },
  ];

  return fields.flatMap(({ value, ...field }) => (value === null ? [] : [{ ...field, value }]));
}

/** The name of the component and the box of its fields. */
function Details({
  component,
  isExpanded,
  onToggle,
}: Readonly<{ component: SbomComponent; isExpanded: boolean; onToggle: () => void }>) {
  return (
    <div className="px-5.25 pt-5.25">
      <div className="mb-3.5 flex rounded-xs border border-border bg-background p-3.5">
        <AkTypography
          variant="h6"
          className="font-mono break-all"
          data-test-sbom-ai-bom-drawer-name
        >
          {component.name || '-'}
        </AkTypography>
      </div>

      <div className="overflow-hidden rounded-xs border border-border bg-background">
        <div className="flex bg-neutral-100 px-3.5 py-1.75">
          <AkTypography variant="subtitle1" fontWeight="medium">
            {akMT('sbomModule.componentDetails')}
          </AkTypography>
        </div>

        <div className="px-3.5">
          {drawerFields(component).map((field, index) => (
            <Fragment key={field.label}>
              {index > 0 && <AkDivider color="light" />}

              <div className="flex w-full py-3.5" data-test-sbom-ai-bom-drawer-field>
                <AkTypography color="textSecondary" className="w-4/12">
                  {field.label}
                </AkTypography>

                <FieldValue value={field.value} isLink={field.isLink} />
              </div>

              {field.hasMore && (
                <MoreLocations
                  locations={evidenceLocations(component)}
                  isExpanded={isExpanded}
                  onToggle={onToggle}
                />
              )}
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Props for the `SbomAiBomDrawer` component. */
interface SbomAiBomDrawerProps {
  /** The component to describe; the drawer is open while there is one. */
  component: SbomComponent | null;
  onClose: () => void;
}

/**
 * The details of one AI component, in a drawer on the right.
 *
 * @param props.component - The component; `null` keeps the drawer closed.
 * @param props.onClose - Called when the drawer asks to close.
 */
export function SbomAiBomDrawer({ component, onClose }: Readonly<SbomAiBomDrawerProps>) {
  const isOpen = component !== null;
  const [shown, setShown] = useState({ component, isOpen, isExpanded: false });

  /*
    The component stays drawn while the drawer slides out after `component`
    becomes null, and the locations start collapsed each time it opens.
  */
  if (shown.isOpen !== isOpen) {
    setShown({
      component: component ?? shown.component,
      isOpen,
      isExpanded: isOpen ? false : shown.isExpanded,
    });
  }

  return (
    <AkDrawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AkDrawerContent className="w-160" aria-describedby={undefined} data-test-sbom-ai-bom-drawer>
        <AkDrawerHeader title={akMT('sbomModule.componentDetails')} closeLabel={akMT('close')} />

        <AkDrawerBody noGutter>
          {shown.component && (
            <Details
              component={shown.component}
              isExpanded={shown.isExpanded}
              onToggle={() => setShown({ ...shown, isExpanded: !shown.isExpanded })}
            />
          )}
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}
