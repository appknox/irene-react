import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkPagination, type AkPaginationPage } from '@irene/ui/ak-pagination';
import { AkTypography } from '@irene/ui/ak-typography';
import NoResult from '@irene/ui/svgs/no-result.svg?react';
import NoVulnerability from '@irene/ui/svgs/no-vulnerability.svg?react';
import type { SbomComponent } from '@irene/api/services/sbom';

import { SbomListState } from '@/features/sbom/components/list-state';
import { useListAnswer } from '@/features/sbom/hooks/use-list-answer';
import { sbomVulnerabilitiesQuery } from '@/features/sbom/queries/sbom';
import { SBOM_PAGE_SIZES } from '@/features/sbom/utils/list-params';

import { SbomVulnerabilityRow } from './vulnerability-row';
import type { VulnerabilityAddress } from './vulnerability-detail';

/** The column names; the reachability column only for a component with a record. */
function ListHead({ showReachability }: Readonly<{ showReachability: boolean }>) {
  const columns = [
    { name: akMT('sbomModule.vulnerabilityId') },
    ...(showReachability ? [{ name: akMT('sbomModule.reachability.title') }] : []),
    { name: akMT('sbomModule.severity'), isCentred: true },
    { name: akMT('sbomModule.cvssV3Score') },
  ];

  return (
    <div className="grid grid-cols-[3fr_1.6fr_1.4fr_1fr] border border-border-strong bg-neutral-100">
      {columns.map(({ name, isCentred }) => (
        <AkTypography
          key={name}
          variant="h6"
          tag="div"
          align={isCentred ? 'center' : 'left'}
          className="px-4.25 py-2.75"
          data-test-sbom-vulnerability-head
        >
          {name}
        </AkTypography>
      ))}
    </div>
  );
}

/**
 * The known vulnerabilities of a component, ten a page. Its paging stays out of
 * the address, and turning a page closes the rows. A refused page says that it
 * could not be loaded and keeps the paging, so it never reads as a component with
 * no known vulnerabilities.
 *
 * @param props.component - The component.
 * @param props.address - The page, for the insight links.
 */
export function SbomComponentVulnerabilities({
  component,
  address,
}: Readonly<{ component: SbomComponent; address: VulnerabilityAddress }>) {
  const [page, setPage] = useState<AkPaginationPage>({ limit: SBOM_PAGE_SIZES[0], offset: 0 });

  /* Read each time a page is asked for, and drawn once it is. */
  const list = useQuery({
    ...sbomVulnerabilitiesQuery(component.id, page),
    staleTime: 0,
    refetchOnReconnect: false,
  });

  const { total, isRefused } = useListAnswer(list, component.id);
  const isLoading = list.isFetching;
  const showReachability = Boolean(component.reachability);

  return (
    <div className="mt-3.5" data-test-sbom-vulnerabilities>
      <SbomListState
        isEmpty={!isLoading && total === 0}
        isPending={isLoading}
        isRefused={isRefused}
        emptyTitle={akMT('sbomModule.knownVulnerabilitiesEmptyText.title')}
        emptyDescription={akMT('sbomModule.knownVulnerabilitiesEmptyText.description')}
        emptyDescriptionClassName="w-[400px] max-w-full text-center"
        illustration={isRefused ? <NoResult aria-hidden /> : <NoVulnerability aria-hidden />}
      >
        <ListHead showReachability={showReachability} />

        <ul>
          {list.data?.items.map((audit) => (
            <SbomVulnerabilityRow
              key={audit.id}
              audit={audit}
              showReachability={showReachability}
              address={address}
            />
          ))}
        </ul>
      </SbomListState>

      {!isLoading && total > 0 && (
        <AkPagination
          totalItems={total}
          limit={page.limit}
          offset={page.offset}
          itemPerPageOptions={SBOM_PAGE_SIZES}
          onPageChange={setPage}
          onItemPerPageChange={setPage}
          tableItemLabel={akMT('vulnerabilities')}
          perPageLabel={akMT('recordPerPage')}
        />
      )}
    </div>
  );
}
