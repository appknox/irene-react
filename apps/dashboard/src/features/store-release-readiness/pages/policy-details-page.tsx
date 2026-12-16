import { useSuspenseQuery } from '@tanstack/react-query';
import { useLayoutEffect, useRef, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkLink } from '@irene/ui/ak-link';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  PlainExplanation,
  StructuredExplanation,
} from '@/features/store-release-readiness/components/policy-explanation';

import { OverrideDrawer } from '@/features/store-release-readiness/components/override-drawer';
import { PolicyDetailsHeader } from '@/features/store-release-readiness/components/policy-details-header';
import { PolicySection } from '@/features/store-release-readiness/components/policy-section';
import { findingOptions } from '@/features/store-release-readiness/queries/store-release-readiness';
import { toAssessmentRow } from '@/features/store-release-readiness/utils/assessment';
import { useOrganization } from '@/hooks/use-organization';

/**
 * Keeps `--policy-details-header-height` on the page root equal to the sticky
 * header's height, so section headings stick below it however many lines a
 * long title wraps to.
 *
 * @returns Refs for the page root and the header.
 */
function useHeaderHeightVariable() {
  const pageRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const page = pageRef.current;
    const header = headerRef.current;

    if (!page || !header) {
      return;
    }

    const measure = () =>
      page.style.setProperty('--policy-details-header-height', `${header.offsetHeight}px`);

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(header);

    return () => observer.disconnect();
  }, []);

  return { pageRef, headerRef };
}

/** Which drawer is open, if either. */
type OpenDrawer = 'confirmation' | 'ignored' | null;

/**
 * One finding of a scan: its outcome, what it found, the policy it checks
 * against, and how it is explained.
 *
 * An owner or admin may ignore a failed finding with a reason, and read back
 * the reason an overridden one was ignored with; either way they also see the
 * finding's evidence laid out and its remediation steps. Anyone else sees the
 * explanation alone. The route has read the finding before this renders, through
 * `ensureFindingOrReturnToScan`.
 *
 * @param props.scanId - The scan the finding belongs to.
 * @param props.findingId - The finding the page shows.
 */
export function StoreReleaseReadinessPolicyDetailsPage({
  scanId,
  findingId,
}: Readonly<{ scanId: string; findingId: string }>) {
  const { data: finding } = useSuspenseQuery(findingOptions(findingId));
  const organization = useOrganization();
  const [openDrawer, setOpenDrawer] = useState<OpenDrawer>(null);
  const { pageRef, headerRef } = useHeaderHeightVariable();

  const row = toAssessmentRow(finding);
  const overridden = finding.isOverridden;
  const isOwnerOrAdmin = organization.isOwner() || organization.isAdmin();
  const showFailedEdit = row.status === 'failed' && isOwnerOrAdmin;
  const showOverrideDescription = overridden && isOwnerOrAdmin;
  const isPassed = row.status === 'passed' && !overridden;

  const drawerProps = {
    row,
    findingId,
    scanId,
    overrideComment: finding.overrideComment,
    onOpenChange: (open: boolean) => {
      if (!open) {
        setOpenDrawer(null);
      }
    },
  };

  return (
    <div
      ref={pageRef}
      className="min-h-[calc(100vh-56px)]"
      data-test-store-release-readiness-policy-details
    >
      <PolicyDetailsHeader
        ref={headerRef}
        row={row}
        onEdit={showFailedEdit ? () => setOpenDrawer('confirmation') : undefined}
        onShowReason={showOverrideDescription ? () => setOpenDrawer('ignored') : undefined}
      />

      <div className="mx-auto w-full max-w-240 px-5.25">
        <PolicySection
          overridden={overridden}
          contentClassName="flex"
          heading={
            <AkTypography
              variant="subtitle1"
              tag="h2"
              data-test-store-release-readiness-policy-details-intro-heading={
                isPassed ? 'evidence' : 'violation'
              }
            >
              {isPassed
                ? akMT('storeReleaseReadiness.evidence')
                : akMT('storeReleaseReadiness.violationDetails')}
            </AkTypography>
          }
        >
          <AkTypography
            className="p-5.25"
            data-test-store-release-readiness-policy-details-violation
          >
            {finding.evidence || '—'}
          </AkTypography>
        </PolicySection>

        <PolicySection
          overridden={overridden}
          contentClassName="flex"
          heading={
            <AkTypography
              variant="subtitle1"
              tag="h2"
              data-test-store-release-readiness-policy-details-intro-heading="policyReference"
            >
              {akMT('storeReleaseReadiness.policyReference')}
            </AkTypography>
          }
        >
          <AkLink
            href={finding.guidelineReference}
            target="_blank"
            rel="noopener noreferrer"
            color="primary"
            underline="always"
            className="p-5.25"
            data-test-store-release-readiness-policy-details-policy-reference
          >
            {finding.guidelineReference}
          </AkLink>
        </PolicySection>

        {showFailedEdit || showOverrideDescription ? (
          <StructuredExplanation finding={finding} overridden={overridden} />
        ) : (
          <PlainExplanation finding={finding} overridden={overridden} />
        )}
      </div>

      <OverrideDrawer variant="ignored" open={openDrawer === 'ignored'} {...drawerProps} />

      <OverrideDrawer
        variant="confirmation"
        open={openDrawer === 'confirmation'}
        {...drawerProps}
      />
    </div>
  );
}
