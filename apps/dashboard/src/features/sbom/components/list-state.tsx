import { Fragment, type ComponentProps, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import EmptyLoadingList from '@irene/ui/svgs/empty-loading-list.svg?react';

import { TableSkeleton } from '@/components/table-skeleton';

/** Props for the `SbomListState` component. */
interface SbomListStateProps {
  isEmpty: boolean;
  isPending: boolean;
  /** The server refused the list, which is said in place of the empty text. */
  isRefused?: boolean;
  emptyTitle: string;
  /** The title's type style, `h5` by default. */
  emptyTitleVariant?: 'h5' | 'h6' | 'body1';
  /** Classes for the text under the illustration, such as its distance from it. */
  emptyTextClassName?: string;
  emptyDescription?: string;
  /** Classes for the description, for a list whose text is width-limited or centered. */
  emptyDescriptionClassName?: string;
  /** A control under an empty list's text. */
  emptyAction?: ReactNode;
  /** The illustration drawn above an empty list's title. */
  illustration: ReactNode;
  /** The columns of the list being waited on; a skeleton of them is drawn while it loads. */
  skeletonColumns?: ComponentProps<typeof TableSkeleton>['columns'];
  /** A CSS height for the state's box; 500px by default. */
  height?: string;
  /** The loading illustration's CSS height; 40% of the box by default. */
  loadingIllustrationHeight?: string;
  /** Replaces the loading illustration. */
  loadingIllustration?: ReactNode;
  children?: ReactNode;
}

/**
 * Stands in for a list that is loading, was refused or has nothing to show, and
 * is the list itself otherwise.
 *
 * Loading draws a skeleton of the table's columns when it is given them, else
 * an illustration with a spinner. Empty draws the illustration and the title. A
 * refused list says that it could not be loaded, never that there is nothing.
 *
 * @param props.isEmpty - The list has no rows, once it has loaded.
 * @param props.isPending - The list is loading.
 * @param props.isRefused - The list could not be read, whatever `isEmpty` says.
 * @param props.emptyTitle - What an empty list says.
 * @param props.emptyTitleVariant - The title's type style.
 * @param props.emptyTextClassName - Classes for the text block.
 * @param props.emptyDescription - A second line under the title.
 * @param props.emptyDescriptionClassName - Classes for that line.
 * @param props.emptyAction - A control under the description.
 * @param props.illustration - Drawn above an empty list's title.
 * @param props.skeletonColumns - The columns to draw skeleton rows for.
 * @param props.height - A CSS height for the box.
 * @param props.loadingIllustrationHeight - A CSS height for the loading illustration.
 * @param props.loadingIllustration - Drawn in place of the loading illustration.
 */
export function SbomListState({
  isEmpty,
  isPending,
  isRefused = false,
  emptyTitle,
  emptyTitleVariant = 'h5',
  emptyTextClassName,
  emptyDescription,
  emptyDescriptionClassName,
  emptyAction,
  illustration,
  skeletonColumns,
  height = '500px',
  loadingIllustrationHeight = '40%',
  loadingIllustration,
  children,
}: Readonly<SbomListStateProps>) {
  if (!isEmpty && !isRefused && !isPending) {
    return children;
  }

  const hasSkeleton = isPending && skeletonColumns !== undefined;

  return (
    <div
      className="
        box-border flex w-full flex-col gap-4.5 rounded-xs border border-border bg-background
        data-[skeleton=false]:items-center data-[skeleton=false]:justify-center
      "
      style={{ height }}
      aria-busy={isPending}
      data-skeleton={hasSkeleton}
      data-test-sbom-list-state
    >
      {hasSkeleton && (
        <TableSkeleton columns={skeletonColumns} rows={8} caption={akMT('loading')} />
      )}

      {isPending && !hasSkeleton && (
        <Fragment>
          {loadingIllustration ?? (
            <EmptyLoadingList
              className="w-auto"
              style={{ height: loadingIllustrationHeight }}
              data-test-sbom-list-state-loading-svg
            />
          )}

          <div className="flex items-center justify-center gap-2.75">
            <AkSpinner />

            <AkTypography data-test-sbom-list-state-loading-text>{akMT('loading')}...</AkTypography>
          </div>
        </Fragment>
      )}

      {!isPending && (
        <div className="flex w-full flex-col items-center justify-center">
          {illustration}

          <div className={cn('mt-3.5 flex flex-col items-center gap-1.75', emptyTextClassName)}>
            <AkTypography variant={emptyTitleVariant} data-test-sbom-list-state-empty-title>
              {isRefused ? akMT('errorCouldNotLoadData') : emptyTitle}
            </AkTypography>

            {!isRefused && emptyDescription && (
              <AkTypography
                color="textSecondary"
                className={emptyDescriptionClassName}
                data-test-sbom-list-state-empty-description
              >
                {emptyDescription}
              </AkTypography>
            )}

            {!isRefused && emptyAction}
          </div>
        </div>
      )}
    </div>
  );
}
