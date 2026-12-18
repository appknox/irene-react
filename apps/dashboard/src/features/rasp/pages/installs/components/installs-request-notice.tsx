import type { UseMutationResult } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription, AkAlertTitle } from '@irene/ui/ak-alert';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import type { ApiRaspApprovalRow } from '@irene/api/services/rasp';

import { raspRefusalText } from '@/features/rasp/utils/refusal';

/**
 * What became of the last revoke or restore request: the approval it opened,
 * which a different member must decide, or rasp-api's refusal, verbatim.
 *
 * @param props.request - The request mutation.
 */
export function RaspInstallRequestNotice<TVariables>({
  request,
}: Readonly<{
  request: UseMutationResult<{ approval: ApiRaspApprovalRow }, unknown, TVariables>;
}>) {
  if (request.isSuccess) {
    return (
      <AkAlert variant="info" data-test-rasp-install-requested>
        <AkAlertDescription>
          {akMT('rasp.installs.list.requested', { id: request.data.approval.id })}{' '}
          <AkRouterLink to="/dashboard/rasp/approvals">
            {akMT('rasp.installs.list.openApprovals')}
          </AkRouterLink>
        </AkAlertDescription>
      </AkAlert>
    );
  }

  if (request.isError) {
    return (
      <AkAlert variant="warning" data-test-rasp-install-request-refused>
        <AkAlertTitle>{akMT('rasp.installs.list.requestRefused')}</AkAlertTitle>

        <AkAlertDescription>{raspRefusalText(request.error)}</AkAlertDescription>
      </AkAlert>
    );
  }

  return null;
}
