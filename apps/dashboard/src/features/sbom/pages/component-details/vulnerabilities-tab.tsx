import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkPagination, type AkPaginationPage } from '@irene/ui/ak-pagination';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import NoVulnerability from '@irene/ui/svgs/no-vulnerability.svg?react';
import type { SbomComponent } from '@irene/api/services/sbom';

import { SbomListState } from '@/features/sbom/components/list-state';
import { sbomVulnerabilitiesQuery } from '@/features/sbom/queries/sbom';
import { SBOM_PAGE_SIZES } from '@/features/sbom/utils/list-params';

import { SbomVulnerabilityRow } from './vulnerability-row';
import type { VulnerabilityAddress } from './vulnerability-detail';

/**
 * A page of the component's vulnerabilities, read each time it is asked for. A
 * refused request says so and leaves the page already shown.
 */
function useVulnerabilities(componentId: string) {
  const [page, setPage] = useState<AkPaginationPage>({ limit: SBOM_PAGE_SIZES[0], offset: 0 });

  const query = useQuery({
    ...sbomVulnerabilitiesQuery(componentId, page),
    staleTime: 0,
    refetchOnReconnect: false,
  });

  const [shown, setShown] = useState(query.data);

  if (query.data && query.data !== shown) {
    setShown(query.data);
  }

  useEffect(() => {
    if (query.error) {
      akNotify.error(getApiErrorMessage(query.error) ?? akMT('pleaseTryAgain'));
    }
  }, [query.error]);

  return {
    page,
    setPage,
    items: shown?.items ?? [],
    total: shown?.count ?? 0,
    isLoading: query.isFetching,
  };
}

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
 * the address, and turning a page closes the rows.
 *
 * @param props.component - The component.
 * @param props.address - The page, for the insight links.
 */
export function SbomComponentVulnerabilities({
  component,
  address,
}: Readonly<{ component: SbomComponent; address: VulnerabilityAddress }>) {
  const { page, setPage, items, total, isLoading } = useVulnerabilities(component.id);
  const showReachability = Boolean(component.reachability);

  return (
    <div className="mt-3.5" data-test-sbom-vulnerabilities>
      <SbomListState
        isEmpty={!isLoading && total === 0}
        isPending={isLoading}
        emptyTitle={akMT('sbomModule.knownVulnerabilitiesEmptyText.title')}
        emptyDescription={akMT('sbomModule.knownVulnerabilitiesEmptyText.description')}
        emptyDescriptionClassName="w-[400px] max-w-full text-center"
        illustration={<NoVulnerability aria-hidden />}
      >
        <ListHead showReachability={showReachability} />

        <ul>
          {items.map((audit) => (
            <SbomVulnerabilityRow
              key={audit.id}
              audit={audit}
              showReachability={showReachability}
              address={address}
            />
          ))}
        </ul>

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
      </SbomListState>
    </div>
  );
}
