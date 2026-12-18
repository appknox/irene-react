import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspApprovalRow } from '@irene/api/services/rasp';

import { RaspStatusChip, RaspTag } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';

import {
  isRaspKillSwitch,
  raspApprovalActionName,
  raspApprovalSummary,
  shortenRaspIdent,
} from '../utils';

/** Props for `RaspApprovalRequest`. */
interface RaspApprovalRequestProps {
  approval: ApiRaspApprovalRow;
  isOwn: boolean;
  canDecide: boolean;
  isDeciding: boolean;
  onDecide: (approve: boolean) => void;
}

/**
 * One request waiting for a second operator: what it asks for, who asked and
 * when, and the decision.
 *
 * Approving is disabled on the member's own request: the person who asks can
 * never be the one who approves, and rasp-api refuses it whatever the page
 * shows. A kill switch says what it does and does not do: it blocks the app
 * version at the next policy fetch, and protection on the device stays on.
 *
 * @param props.approval - The request.
 * @param props.isOwn - Whether the signed-in member requested it.
 * @param props.canDecide - Whether the member holds `policy:write`.
 * @param props.isDeciding - Whether a decision is in flight.
 * @param props.onDecide - Approves (true) or refuses (false) the request.
 */
export function RaspApprovalRequest({
  approval,
  isOwn,
  canDecide,
  isDeciding,
  onDecide,
}: Readonly<RaspApprovalRequestProps>) {
  const hintId = `rasp-approval-own-${approval.id}`;

  return (
    <li
      className="
        flex flex-wrap items-start justify-between gap-4 border-b border-border px-4 py-3
        last:border-b-0
      "
      data-test-rasp-approval={approval.id}
    >
      <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <RaspTag label={raspApprovalActionName(approval.action)} />

          <RaspStatusChip status="warned" label={akMT('rasp.approvals.needsSecond')} />
        </div>

        <AkTypography tag="h3" variant="subtitle2" className="font-mono break-all">
          {raspApprovalSummary(approval.payload)}
        </AkTypography>

        <div className="flex flex-wrap items-center gap-1">
          <AkTypography tag="span" variant="body2" color="textSecondary">
            {akMT('rasp.approvals.requestedBy')}
          </AkTypography>

          <AkTypography
            tag="span"
            variant="body2"
            className="font-mono"
            title={approval.requestedBy}
            data-test-rasp-approval-requester
          >
            {isOwn ? akMT('rasp.approvals.you') : shortenRaspIdent(approval.requestedBy)}
          </AkTypography>

          <AkTypography tag="span" variant="body2" color="textSecondary">
            ·
          </AkTypography>

          <RaspTimestamp iso={approval.requestedAt} withRelative={false} />
        </div>

        {isRaspKillSwitch(approval.action) && (
          <AkTypography variant="body2" color="textSecondary" data-test-rasp-approval-kill-switch>
            {akMT('rasp.approvals.killSwitchNote')}
          </AkTypography>
        )}
      </div>

      <div className="flex flex-col items-end gap-1">
        <div className="flex items-center gap-2">
          <AkButton
            variant="outlined"
            color="neutral"
            disabled={!canDecide || isDeciding}
            onClick={() => onDecide(false)}
            data-test-rasp-approval-refuse
          >
            {akMT('rasp.approvals.refuse')}
          </AkButton>

          <AkButton
            disabled={!canDecide || isDeciding || isOwn}
            aria-describedby={isOwn ? hintId : undefined}
            onClick={() => onDecide(true)}
            data-test-rasp-approval-approve
          >
            {akMT('rasp.approvals.approve')}
          </AkButton>
        </div>

        {isOwn && (
          <AkTypography id={hintId} variant="body2" color="textSecondary">
            {akMT('rasp.approvals.ownRequest')}
          </AkTypography>
        )}
      </div>
    </li>
  );
}
