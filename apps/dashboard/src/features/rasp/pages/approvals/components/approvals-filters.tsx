import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import type { ApiRaspApprovalRow } from '@irene/api/services/rasp';

import {
  RASP_APPROVALS_ANY,
  raspApprovalActionName,
  shortenRaspIdent,
  type RaspApprovalsFilter,
} from '../utils';

/** Props for `RaspApprovalsFilters`. */
interface RaspApprovalsFiltersProps {
  pending: ApiRaspApprovalRow[];
  subject: string | undefined;
  filter: RaspApprovalsFilter;
  onChange: (filter: RaspApprovalsFilter) => void;
}

/**
 * The filters over the pending requests, offering only the actions and
 * requesters the requests carry; the member's own identifier reads as "you".
 *
 * @param props.pending - The pending requests.
 * @param props.subject - The signed-in member's subject, once known.
 * @param props.filter - The filter.
 * @param props.onChange - Called with the filter changed.
 */
export function RaspApprovalsFilters({
  pending,
  subject,
  filter,
  onChange,
}: Readonly<RaspApprovalsFiltersProps>) {
  const actions = [...new Set(pending.map((row) => row.action))].sort();
  const requesters = [...new Set(pending.map((row) => row.requestedBy))].sort();

  return (
    <div className="flex flex-wrap items-end gap-4 border-b border-border px-4 py-3">
      <div className="flex w-60 flex-col gap-1">
        <AkLabel id="rasp-approvals-action-label" size="small">
          {akMT('rasp.approvals.filters.action')}
        </AkLabel>

        <AkSelect value={filter.action} onValueChange={(action) => onChange({ ...filter, action })}>
          <AkSelectTrigger aria-labelledby="rasp-approvals-action-label" className="h-9 w-full">
            <AkSelectValue />
          </AkSelectTrigger>

          <AkSelectContent position="popper">
            <AkSelectItem value={RASP_APPROVALS_ANY}>
              {akMT('rasp.approvals.filters.allActions')}
            </AkSelectItem>

            {actions.map((action) => (
              <AkSelectItem key={action} value={action}>
                {raspApprovalActionName(action)}
              </AkSelectItem>
            ))}
          </AkSelectContent>
        </AkSelect>
      </div>

      <div className="flex w-60 flex-col gap-1">
        <AkLabel id="rasp-approvals-requester-label" size="small">
          {akMT('rasp.approvals.filters.requester')}
        </AkLabel>

        <AkSelect
          value={filter.requester}
          onValueChange={(requester) => onChange({ ...filter, requester })}
        >
          <AkSelectTrigger aria-labelledby="rasp-approvals-requester-label" className="h-9 w-full">
            <AkSelectValue />
          </AkSelectTrigger>

          <AkSelectContent position="popper">
            <AkSelectItem value={RASP_APPROVALS_ANY}>
              {akMT('rasp.approvals.filters.anyone')}
            </AkSelectItem>

            {requesters.map((requester) => (
              <AkSelectItem key={requester} value={requester}>
                {requester === subject ? akMT('rasp.approvals.you') : shortenRaspIdent(requester)}
              </AkSelectItem>
            ))}
          </AkSelectContent>
        </AkSelect>
      </div>

      <div className="flex w-60 flex-col gap-1">
        <AkLabel htmlFor="rasp-approvals-app" size="small">
          {akMT('rasp.approvals.filters.app')}
        </AkLabel>

        <AkInput
          id="rasp-approvals-app"
          value={filter.app}
          maxLength={255}
          placeholder={akMT('rasp.approvals.filters.appPlaceholder')}
          onChange={(event) => onChange({ ...filter, app: event.target.value })}
        />
      </div>
    </div>
  );
}
