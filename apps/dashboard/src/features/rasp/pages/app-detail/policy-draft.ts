import type { ApiRaspPolicyResponseRow, ApiRaspResponseChange } from '@irene/api/services/rasp';

/** The changes nobody was asked to approve yet, by protection. */
export type RaspPolicyDraft = Record<string, ApiRaspResponseChange>;

/** The responses to choose from, the mildest first. */
export const RASP_RESPONSES = ['monitor', 'soft_block', 'hard_block'] as const;

/** A protection as it would be after the draft. */
export interface RaspDraftedResponse extends ApiRaspPolicyResponseRow {
  isEdited: boolean;
}

/** What a soft block does, which only counts for a soft block. */
const softOf = ({
  response,
  softBlockAction,
}: Pick<ApiRaspPolicyResponseRow, 'response'> & {
  softBlockAction?: ApiRaspPolicyResponseRow['softBlockAction'];
}) => (response === 'soft_block' ? (softBlockAction ?? 'warn') : null);

/**
 * Leaves out of a draft what the live policy already does, and protections it
 * does not know.
 *
 * @param rows - What each protection does now.
 * @param draft - The changes.
 * @returns The changes that change something.
 */
export const raspDraftChanges = (rows: ApiRaspPolicyResponseRow[], draft: RaspPolicyDraft) =>
  Object.fromEntries(
    rows.flatMap((row) => {
      const change = draft[row.id];

      const changes =
        change && (change.response !== row.response || softOf(change) !== softOf(row));

      return changes ? [[row.id, change]] : [];
    })
  );

/**
 * Lays a draft over what is live.
 *
 * @param rows - What each protection does now.
 * @param changes - The changes that change something.
 * @returns Every protection as it would be, marked when it is edited.
 */
export const raspWithDraft = (
  rows: ApiRaspPolicyResponseRow[],
  changes: RaspPolicyDraft
): RaspDraftedResponse[] =>
  rows.map((row) => {
    const change = changes[row.id];

    return change
      ? { ...row, response: change.response, softBlockAction: softOf(change), isEdited: true }
      : { ...row, isEdited: false };
  });

/**
 * Drafts one response for every protection that has one.
 *
 * @param rows - The protections.
 * @param response - The response.
 * @returns The draft.
 */
export const raspDraftForAll = (
  rows: ApiRaspPolicyResponseRow[],
  response: ApiRaspResponseChange['response']
): RaspPolicyDraft =>
  Object.fromEntries(
    rows.filter((row) => row.response !== 'built_in').map((row) => [row.id, { response }])
  );
