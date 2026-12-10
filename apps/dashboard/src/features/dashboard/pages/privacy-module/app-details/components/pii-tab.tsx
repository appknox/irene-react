import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  PrivacyService,
  type ApiPii,
  type ApiPrivacyScanRequest,
} from '@irene/api/services/privacy';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkChip } from '@irene/ui/ak-chip';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import PrivacyInProgressIllustration from '@irene/ui/svgs/privacy-in-progress.svg?react';
import PrivacyNotFoundIllustration from '@irene/ui/svgs/privacy-not-found.svg?react';
import PrivacyUploadIllustration from '@irene/ui/svgs/privacy-upload.svg?react';
import TurnOnSettingsIllustration from '@irene/ui/svgs/turn-on-settings.svg?react';

import { PoweredByAiChip, PoweredByAiDrawer } from '@/components/powered-by-ai';
import { useOrganization } from '@/hooks/use-organization';
import { hasScanFindings, piiDataOptions, privacyKeys } from '@/queries/privacy';

import { PrivacyLoader } from '../../components/privacy-loader';
import { PrivacyStatus } from '../../components/privacy-status';
import { UnreadMark } from '../../components/unread-mark';
import { PII_AI_SECTIONS } from '../pii-ai-sections';
import { PiiDrawer } from './pii-drawer';
import { PiiRowContext, usePiiRow } from './pii-row-context';

const column = createAkTableColumns<ApiPii>();

const PII_COLUMNS = column.columns([
  column.accessor('type', {
    header: () => akMT('privacyModule.piiCategory'),
    meta: { width: '35%' },

    cell: ({ row }) => <PiiCategory pii={row.original} />,
  }),

  column.display({
    id: 'data-found',
    header: () => akMT('privacyModule.piiDataFound'),
    cell: ({ row }) => <PiiDataFound pii={row.original} />,
  }),
]);

interface PiiTabProps {
  request?: ApiPrivacyScanRequest;
  isPiiOn: boolean;
  isPiiUnknown: boolean;
}

/**
 * The personal data the app was found to handle, by category.
 *
 * What is found here is an AI's reading rather than a match against a fixed
 * list, so the screen says so. A category is marked unread until it is opened,
 * which is also what tells the server the reader has seen it.
 *
 * @param props.request - The personal-data scan, absent until it has been read.
 * @param props.isPiiOn - Whether personal-data detection is on for this organization.
 * @param props.isPiiUnknown - Whether that is still being established.
 */
export function PiiTab({ request, isPiiOn, isPiiUnknown }: Readonly<PiiTabProps>) {
  const queryClient = useQueryClient();
  const isOwner = useOrganization().isOwner();

  const [selected, setSelected] = useState<ApiPii | null>(null);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);

  const { data: piiData, isPending } = useQuery(
    piiDataOptions(request?.id, hasScanFindings(request?.status))
  );

  /* Opening a category is what marks it read, so the mark clears as it is looked at. */
  const markSeen = useMutation({
    mutationFn: (pii: ApiPii) => PrivacyService.markPiiTypeSeen(request?.id ?? '', pii.type),

    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: privacyKeys.piiData(request?.id ?? 'none') }),

    onError: () => akNotify.error(akMT('pleaseTryAgain')),
  });

  const openCategory = (pii: ApiPii) => {
    setSelected(pii);

    if (pii.highlight) {
      markSeen.mutate(pii);
    }
  };

  if (isPiiUnknown || (request && isPending && hasScanFindings(request.status))) {
    return <PrivacyLoader />;
  }

  if (
    request?.status === ENUMS.PM_PII_STATUS.STARTED ||
    request?.status === ENUMS.PM_PII_STATUS.PENDING
  ) {
    return (
      <PrivacyStatus
        illustration={<PrivacyInProgressIllustration />}
        heading={akMT('privacyModule.piiInProgressHeading')}
        description={akMT('privacyModule.piiInProgressDescription')}
      />
    );
  }

  if (request?.status === ENUMS.PM_PII_STATUS.FAILED) {
    return (
      <PrivacyStatus
        illustration={<PrivacyUploadIllustration />}
        heading={akMT('privacyModule.piiFailedHeading')}
        description={akMT('privacyModule.failedDescription')}
      />
    );
  }

  /* No scan at all: either the feature is off, or the app predates it being on. */
  if (!request) {
    return isPiiOn ? (
      <PrivacyStatus
        illustration={<PrivacyUploadIllustration />}
        heading={akMT('privacyModule.emptyPiiHeader')}
        description={akMT('privacyModule.piiReupload')}
      />
    ) : (
      <PrivacyStatus
        illustration={<TurnOnSettingsIllustration />}
        heading={akMT('turnOnFeatureOrgSettings')}
        description={
          <span className="flex flex-col items-center gap-4">
            {akMT('privacyModule.turnOnSettingsDesc')}

            {isOwner && (
              <AkButton asChild data-test-privacy-pii-org-settings>
                <a
                  href="/dashboard/organization/settings/ai-powered-features"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {akMT('goToOrgSettings')}
                </a>
              </AkButton>
            )}
          </span>
        }
      />
    );
  }

  if ((piiData?.count ?? 0) === 0) {
    return (
      <PrivacyStatus
        illustration={<PrivacyNotFoundIllustration />}
        heading={akMT('privacyModule.emptyPiiHeader')}
        description={akMT('privacyModule.emptyPiiDesc')}
      />
    );
  }

  return (
    <PiiRowContext value={{ onOpenCategory: openCategory }}>
      <div className="flex flex-col" data-test-privacy-pii-tab>
        <div className="flex justify-end p-3">
          <button
            type="button"
            onClick={() => setIsAiDrawerOpen(true)}
            className="cursor-pointer"
            aria-label={String(akMT('poweredByAi'))}
            data-test-privacy-pii-ai-chip
          >
            <PoweredByAiChip clickable />
          </button>
        </div>

        <AkTable
          columns={PII_COLUMNS}
          data={piiData?.items ?? []}
          hoverable
          getRowId={(pii) => String(pii.id)}
          caption={akMT('privacyModule.pii')}
          data-test-privacy-pii-table
        />

        <PiiDrawer pii={selected} onClose={() => setSelected(null)} />

        <PoweredByAiDrawer
          open={isAiDrawerOpen}
          onOpenChange={setIsAiDrawerOpen}
          sections={PII_AI_SECTIONS}
        />
      </div>
    </PiiRowContext>
  );
}

/**
 * The category a row is about, which is also the way into it.
 *
 * @param props.pii - The category and everything found under it.
 */
function PiiCategory({ pii }: Readonly<{ pii: ApiPii }>) {
  const { onOpenCategory } = usePiiRow();

  return (
    <button
      type="button"
      onClick={() => onOpenCategory(pii)}
      className="cursor-pointer text-left hover:underline"
      data-test-privacy-pii-category
    >
      <AkTypography>{pii.type}</AkTypography>
    </button>
  );
}

/**
 * What was found in one category: the first value, and how many more there are.
 *
 * @param props.pii - The category and everything found under it.
 */
function PiiDataFound({ pii }: Readonly<{ pii: ApiPii }>) {
  const extra = pii.pii_data.length - 1;

  return (
    <span className="flex items-center gap-1" data-test-privacy-pii-data-found>
      <UnreadMark isUnread={pii.highlight} />

      <AkTypography className="truncate" data-test-privacy-pii-data-value>
        {pii.pii_data[0]?.value}
      </AkTypography>

      {extra > 0 && (
        <AkChip
          size="small"
          variant="semi-filled-outlined"
          label={akMT('privacyModule.andMore', { count: extra })}
          data-test-privacy-pii-data-more
        />
      )}
    </span>
  );
}
