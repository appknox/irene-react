import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkTypography } from '@irene/ui/ak-typography';
import PrivacyNotFoundIllustration from '@irene/ui/svgs/privacy-not-found.svg?react';
import type { ApiPrivacyScanRequest } from '@irene/api/services/privacy';
import type { AkPaginationPage } from '@irene/ui/ak-pagination/helpers';

import { dangerousPermissionsOptions, hasScanFindings } from '@/queries/privacy';

import { PrivacyLoader } from '../../components/privacy-loader';
import { PrivacyStatus } from '../../components/privacy-status';
import { DEFAULT_FINDINGS_PAGE_SIZE, FINDINGS_PAGE_SIZES } from '../utils/findings-tabs';

interface PermissionsTabProps {
  request?: ApiPrivacyScanRequest;
  isRequestPending?: boolean;
}

/**
 * The permissions the app asks for that can reach personal data.
 *
 * @param props.request - The permission scan, absent until it has been read.
 * @param props.isRequestPending - Whether the scan itself is still being read.
 */
export function PermissionsTab({ request, isRequestPending }: Readonly<PermissionsTabProps>) {
  const [limit, setLimit] = useState(DEFAULT_FINDINGS_PAGE_SIZE);
  const [offset, setOffset] = useState(0);

  const { data: page, isPending } = useQuery(
    dangerousPermissionsOptions(request?.id, { limit, offset }, hasScanFindings(request?.status))
  );

  const openPage = ({ limit: nextLimit, offset: nextOffset }: AkPaginationPage) => {
    setLimit(nextLimit);
    setOffset(nextOffset);
  };

  if (isRequestPending || (request && isPending && hasScanFindings(request.status))) {
    return <PrivacyLoader />;
  }

  const permissions = page?.items ?? [];
  const totalItems = page?.count ?? 0;

  if (totalItems === 0) {
    return (
      <PrivacyStatus
        illustration={<PrivacyNotFoundIllustration />}
        heading={akMT('privacyModule.emptyDangerPermsHeader')}
        description={akMT('privacyModule.emptyDangerPermsDesc')}
      />
    );
  }

  return (
    <div className="flex flex-col" data-test-privacy-permissions-tab>
      <AkTypography className="p-3.5" data-test-privacy-permissions-description>
        {akMT('privacyModule.dangerPermsDetected')}
      </AkTypography>

      <AkDivider />

      <ul data-test-privacy-permissions-list>
        {permissions.map((permission) => (
          <li key={permission.id}>
            <div className="flex flex-col gap-0.875 p-3.5" data-test-privacy-permission>
              <AkTypography fontWeight="medium" data-test-privacy-permission-name>
                {permission.permission_name}
              </AkTypography>

              <AkTypography data-test-privacy-permission-category>
                {permission.category}
              </AkTypography>
            </div>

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
        tableItemLabel={akMT('privacyModule.permissions')}
        perPageLabel={akMT('recordPerPage')}
      />
    </div>
  );
}
