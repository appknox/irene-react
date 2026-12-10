import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPagination } from '@irene/ui/ak-pagination';
import type { AkPaginationPage } from '@irene/ui/ak-pagination/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import PrivacyNotFoundIllustration from '@irene/ui/svgs/privacy-not-found.svg?react';
import type { ApiPrivacyScanRequest, ApiTracker } from '@irene/api/services/privacy';

import { hasScanFindings, trackersOptions } from '@/queries/privacy';

import { PrivacyLoader } from '../../components/privacy-loader';
import { PrivacyStatus } from '../../components/privacy-status';
import { FINDINGS_PAGE_SIZES, DEFAULT_FINDINGS_PAGE_SIZE } from '../findings';

import { TrackerDrawer } from './tracker-drawer';

interface TrackersTabProps {
  request?: ApiPrivacyScanRequest;
}

/**
 * The trackers found in the app, and what each one is for.
 *
 * @param props.request - The tracker scan, absent until it has been read.
 */
export function TrackersTab({ request }: Readonly<TrackersTabProps>) {
  const [limit, setLimit] = useState(DEFAULT_FINDINGS_PAGE_SIZE);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<ApiTracker | null>(null);

  const { data: page, isPending } = useQuery(
    trackersOptions(request?.id, { limit, offset }, hasScanFindings(request?.status))
  );

  const openPage = ({ limit: nextLimit, offset: nextOffset }: AkPaginationPage) => {
    setLimit(nextLimit);
    setOffset(nextOffset);
  };

  if (request && isPending && hasScanFindings(request.status)) {
    return <PrivacyLoader />;
  }

  const trackers = page?.items ?? [];
  const totalItems = page?.count ?? 0;

  if (totalItems === 0) {
    return (
      <PrivacyStatus
        illustration={<PrivacyNotFoundIllustration />}
        heading={akMT('privacyModule.emptyTrackersHeader')}
        description={akMT('privacyModule.emptyTrackersDesc')}
      />
    );
  }

  return (
    <div className="flex flex-col" data-test-privacy-trackers-tab>
      <AkTypography className="p-3" data-test-privacy-trackers-description>
        {akMT('privacyModule.trackerDetected')}
      </AkTypography>

      <AkDivider />

      <ul data-test-privacy-trackers-list>
        {trackers.map((tracker) => (
          <li key={tracker.id}>
            <button
              type="button"
              className="
                flex w-full cursor-pointer flex-col gap-2 p-3 text-left
                hover:bg-hover-light
              "
              onClick={() => setSelected(tracker)}
              data-test-privacy-tracker
            >
              <span className="flex items-center gap-1">
                <AkTypography fontWeight="medium" data-test-privacy-tracker-name>
                  {tracker.name}
                </AkTypography>

                <AkIcon name="material-symbols:arrow-right" />
              </span>

              <TrackerCategories categories={tracker.categories} />
            </button>

            <AkDivider />
          </li>
        ))}
      </ul>

      <AkPagination
        totalItems={totalItems}
        limit={limit}
        offset={offset}
        itemPerPageOptions={FINDINGS_PAGE_SIZES}
        onPageChange={openPage}
        onItemPerPageChange={openPage}
        tableItemLabel={akMT('privacyModule.trackers')}
        perPageLabel={akMT('recordPerPage')}
      />

      <TrackerDrawer tracker={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

/**
 * What a tracker is for, or that nothing says.
 *
 * @param props.categories - The categories the tracker falls under.
 */
export function TrackerCategories({ categories }: Readonly<{ categories: string[] }>) {
  if (categories.length === 0) {
    return (
      <AkChip variant="semi-filled" label={akMT('privacyModule.noCategories')} />
    );
  }

  return (
    <span className="flex flex-wrap items-center gap-1">
      {categories.map((category) => (
        <AkChip
          key={category}
          variant="semi-filled"
          label={category}
          data-test-privacy-tracker-category
        />
      ))}
    </span>
  );
}
