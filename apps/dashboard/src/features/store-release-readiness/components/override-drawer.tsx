import { zodResolver } from '@hookform/resolvers/zod';
import { Fragment } from 'react';
import { useForm } from 'react-hook-form';

import { getApiErrorMessage, getApiFieldErrors, isRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkFormProvider } from '@irene/ui/ak-form';
import { AkTextarea } from '@irene/ui/ak-textarea';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import { akNotify } from '@irene/ui/notify';

import {
  buildOverrideReasonSchema,
  OverrideReasonFormField,
  type OverrideReasonFormSchema,
} from '@/features/store-release-readiness/schemas/override-reason';

import { AssessmentStatusCell } from '@/features/store-release-readiness/components/assessment-status-cell';
import { useOverrideFindingMutation } from '@/features/store-release-readiness/queries/store-release-readiness';
import type { AssessmentPolicyRow } from '@/features/store-release-readiness/utils/assessment';

/**
 * The finding the drawer is about: its category, title and outcome, with an
 * overridden one shown as failed turned passed.
 *
 * @param props.row - The finding, as its scan's table lists it.
 */
function OverrideSummary({ row }: Readonly<{ row: AssessmentPolicyRow }>) {
  return (
    <div className="flex items-center justify-between p-5.25">
      <div className="flex flex-col gap-1">
        <AkTypography
          tag="h6"
          color="textSecondary"
          fontWeight="medium"
          className="text-sm uppercase"
          data-test-store-release-readiness-policy-details-category
        >
          {row.categoryLabel}
        </AkTypography>

        <AkTypography
          variant="subtitle1"
          className="mr-8.75"
          data-test-store-release-readiness-policy-details-title
        >
          {row.titleLabel}
        </AkTypography>
      </div>

      <div data-test-store-release-readiness-policy-details-status-cell>
        <AssessmentStatusCell row={row} showOverriddenEditIcon={false} />
      </div>
    </div>
  );
}

type OverrideFormProps = {
  row: AssessmentPolicyRow;
  findingId: string;
  scanId: string;
  onClose: () => void;
};

/**
 * Asks why a failed finding should be ignored, and overrides it with that reason.
 *
 * It lives inside the drawer's content, so closing the drawer unmounts it and
 * the next opening starts with an empty reason.
 *
 * @param props.row - The finding, as its scan's table lists it.
 * @param props.findingId - The finding to override.
 * @param props.scanId - The scan it belongs to, read again once it is overridden.
 * @param props.onClose - Closes the drawer.
 */
function OverrideForm({ row, findingId, scanId, onClose }: Readonly<OverrideFormProps>) {
  const form = useForm<OverrideReasonFormSchema>({
    resolver: zodResolver(buildOverrideReasonSchema()),
    defaultValues: { comment: '' },
  });

  const override = useOverrideFindingMutation(findingId, scanId);

  const submit = form.handleSubmit(async ({ comment }) => {
    try {
      await override.mutateAsync(comment);

      akNotify.success(akMT('storeReleaseReadiness.overrideIgnoreSuccess'));
      onClose();
    } catch (error) {
      /* A rate-limited refusal is left to the countdown, which already says so. */
      if (isRateLimited(error)) {
        return;
      }

      const commentMessage = getApiFieldErrors<'comment'>(error).comment?.[0];

      if (commentMessage) {
        form.setError('comment', { message: commentMessage });

        return;
      }

      akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'));
    }
  });

  return (
    <AkFormProvider {...form}>
      <form noValidate onSubmit={submit}>
        <AkTypography className="px-5.25 pt-3.5">
          {akMT('storeReleaseReadiness.overrideIgnoreConfirmPrompt')}
        </AkTypography>

        <OverrideSummary row={row} />

        <OverrideReasonFormField
          name="comment"
          label={akMT('reason')}
          labelProps={{ className: cn('text-sm font-semibold text-foreground-muted') }}
          className="gap-1.75 px-5.25 pb-3.5"
        >
          <AkTextarea
            rows={6}
            placeholder={akMT('storeReleaseReadiness.overrideIgnoreReasonPlaceholder')}
            data-test-store-release-readiness-policy-details-override-reason-input
          />
        </OverrideReasonFormField>

        <AkDivider color="dark" />

        <div className="flex items-center gap-3.5 px-5.25 py-3.5">
          <AkButton
            type="submit"
            loading={override.isPending}
            disabled={!form.formState.isValid || override.isPending}
            data-test-store-release-readiness-policy-details-override-reason-save-button
          >
            {akMT('storeReleaseReadiness.yesIgnore')}
          </AkButton>

          <AkButton
            type="button"
            variant="outlined"
            color="neutral"
            onClick={onClose}
            data-test-store-release-readiness-policy-details-override-reason-cancel-button
          >
            {akMT('cancel')}
          </AkButton>
        </div>
      </form>
    </AkFormProvider>
  );
}

/**
 * Why a finding was overridden, read back without a way to change it.
 *
 * @param props.row - The finding, as its scan's table lists it.
 * @param props.comment - The reason given when it was overridden.
 */
function OverrideReason({
  row,
  comment,
}: Readonly<{ row: AssessmentPolicyRow; comment: string | null }>) {
  return (
    <Fragment>
      <OverrideSummary row={row} />

      <div className="flex flex-col gap-1.75 px-5.25 pb-3.5">
        <AkTypography
          tag="span"
          color="textSecondary"
          className="text-sm font-semibold"
          data-test-store-release-readiness-policy-details-override-reason-label
        >
          {akMT('reason')}
        </AkTypography>

        <AkTypography
          className="
            inline-flex w-full max-w-full items-start justify-start rounded-sm border border-border
            p-2.75 break-words whitespace-pre-wrap text-foreground
          "
          data-test-store-release-readiness-policy-details-override-reason-value
        >
          {comment}
        </AkTypography>
      </div>
    </Fragment>
  );
}

type OverrideDrawerProps = {
  variant: 'confirmation' | 'ignored';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: AssessmentPolicyRow;
  findingId: string;
  scanId: string;
  overrideComment: string | null;
};

/**
 * The drawer an owner or admin overrides a failed finding from, or reads back
 * why an overridden one was ignored.
 *
 * @param props.variant - `confirmation` asks for a reason and overrides; `ignored` shows the reason given.
 * @param props.open - Whether the drawer is open.
 * @param props.onOpenChange - Called with the next open state.
 * @param props.row - The finding, as its scan's table lists it.
 * @param props.findingId - The finding.
 * @param props.scanId - The scan it belongs to.
 * @param props.overrideComment - The reason given when it was overridden.
 */
export function OverrideDrawer({
  variant,
  open,
  onOpenChange,
  row,
  findingId,
  scanId,
  overrideComment,
}: Readonly<OverrideDrawerProps>) {
  const isConfirmation = variant === 'confirmation';

  const title = isConfirmation
    ? akMT('storeReleaseReadiness.overrideConfirmDrawerTitle')
    : akMT('storeReleaseReadiness.overrideIgnoreDrawerTitle');

  return (
    <AkDrawer open={open} onOpenChange={onOpenChange}>
      <AkDrawerContent
        aria-describedby={undefined}
        className="w-162.5 max-w-full"
        data-test-store-release-readiness-policy-details-drawer={variant}
      >
        <AkDrawerHeader title={title} closeLabel={akMT('close')} />

        <AkDrawerBody noGutter>
          <div className="m-5.25 rounded-xs border border-border">
            {isConfirmation ? (
              <OverrideForm
                row={row}
                findingId={findingId}
                scanId={scanId}
                onClose={() => onOpenChange(false)}
              />
            ) : (
              <OverrideReason row={row} comment={overrideComment} />
            )}
          </div>
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}
