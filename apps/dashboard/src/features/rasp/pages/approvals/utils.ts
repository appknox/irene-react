import type { ApiRaspApprovalRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';

/** The strong actions rasp-api opens an approval for, as the console names them. */
const ACTION_NAMES = {
  'policy.publish': 'publish',
  'policy.rollback': 'rollback',
  'kill_switch.block': 'killSwitchBlock',
  'kill_switch.unblock': 'killSwitchUnblock',
  'install.revoke': 'installRevoke',
  'install.restore': 'installRestore',
  'install.recover': 'installRecover',
} as const;

/**
 * Whether an approval's action is one the console has a name for.
 *
 * @param action - The action as rasp-api spells it.
 * @returns True for the seven strong actions.
 */
const isNamedAction = (action: string): action is keyof typeof ACTION_NAMES =>
  action in ACTION_NAMES;

/**
 * Names an approval's action in the account's language; an action the console
 * does not know reads as rasp-api spells it.
 *
 * @param action - The action, e.g. `policy.publish`.
 * @returns Its name, e.g. "Publish policy".
 */
export const raspApprovalActionName = (action: string) =>
  isNamedAction(action) ? akMT(`rasp.approvals.actions.${ACTION_NAMES[action]}`) : action;

/**
 * Whether an approval blocks or unblocks app versions: a kill switch, which
 * stops the app at its next policy fetch and never switches protection off.
 *
 * @param action - The approval's action.
 * @returns True for both kill switch actions.
 */
export const isRaspKillSwitch = (action: string) => action.startsWith('kill_switch.');

/**
 * Summarises what an approval asks for in one line, as the console it
 * replaces did: the app and the first rule a publish sets (with how many more),
 * else the app, else the start of the payload.
 *
 * @param payload - The approval's payload.
 * @returns The line.
 */
export function raspApprovalSummary(payload: ApiRaspApprovalRow['payload']): string {
  const appId = typeof payload.appId === 'string' ? payload.appId : undefined;
  const document = payload.document as { rules?: Record<string, { action?: string }> } | undefined;
  const rules = Object.entries(document?.rules ?? {});
  const [first] = rules;

  if (first) {
    const more = rules.length > 1 ? ` (+${rules.length - 1})` : '';

    return `${appId} · ${first[0]} → ${first[1]?.action ?? 'LOG'}${more}`;
  }

  return appId ?? JSON.stringify(payload).slice(0, 60);
}

/**
 * Shortens a principal's identifier for a narrow cell, as the console it
 * replaces did; the whole value goes in the element's title.
 *
 * @param ident - The identifier.
 * @returns Its first twelve characters and an ellipsis, or the identifier when shorter.
 */
export const shortenRaspIdent = (ident: string) =>
  ident.length > 12 ? `${ident.slice(0, 12)}…` : ident;

/** A filter's value for every option. */
export const RASP_APPROVALS_ANY = 'any';

/** What the pending requests are narrowed by. */
export interface RaspApprovalsFilter {
  action: string;
  requester: string;
  app: string;
}

/** The filter that narrows nothing. */
export const RASP_APPROVALS_NO_FILTER: RaspApprovalsFilter = {
  action: RASP_APPROVALS_ANY,
  requester: RASP_APPROVALS_ANY,
  app: '',
};

/**
 * Narrows the pending requests by action, requester and app.
 *
 * @param pending - The pending requests.
 * @param filter - The filter.
 * @returns The requests that pass it.
 */
export const raspFilterApprovals = (pending: ApiRaspApprovalRow[], filter: RaspApprovalsFilter) => {
  const needle = filter.app.trim().toLowerCase();

  return pending.filter(
    (row) =>
      (filter.action === RASP_APPROVALS_ANY || row.action === filter.action) &&
      (filter.requester === RASP_APPROVALS_ANY || row.requestedBy === filter.requester) &&
      (typeof row.payload.appId === 'string' ? row.payload.appId : '')
        .toLowerCase()
        .includes(needle)
  );
};
