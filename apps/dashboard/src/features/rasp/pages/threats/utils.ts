import { akMT } from '@irene/translations/intl';
import type { ApiRaspEventRow } from '@irene/api/services/rasp';
import type { RaspStatus } from '@/features/rasp/components/rasp-status-chip';

/** The fields an event must carry as non-empty text to be shown as a threat. */
const REQUIRED_TEXT_FIELDS = [
  'eventId',
  'appId',
  'threatId',
  'severity',
  'action',
  'timestamp',
  'installId',
  'buildId',
  'osVersion',
] as const;

/**
 * Whether a stored event carries every field a threat is shown with. An event
 * that does not stays in the record; the Events tab counts it apart rather
 * than drawing a threat from it.
 *
 * @param row - The event as rasp-api stored it.
 * @returns True when every required field is non-empty text and the risk score a finite number.
 */
export function isRaspRenderableEvent(row: unknown): row is ApiRaspEventRow {
  if (!row || typeof row !== 'object') {
    return false;
  }

  const fields = new Map(Object.entries(row));

  const hasText = REQUIRED_TEXT_FIELDS.every((field) => {
    const value = fields.get(field);

    return typeof value === 'string' && value.length > 0;
  });

  const riskScore = fields.get('riskScore');

  return hasText && typeof riskScore === 'number' && Number.isFinite(riskScore);
}

/**
 * Splits a page of stored events into those shown as threats and those that
 * lack a field to be.
 *
 * @param rows - The page, as rasp-api answered it.
 * @returns The complete events, and the incomplete ones as stored.
 */
export function partitionRaspEvents(rows: readonly unknown[]) {
  const complete: ApiRaspEventRow[] = [];
  const incomplete: unknown[] = [];

  for (const row of rows) {
    if (isRaspRenderableEvent(row)) {
      complete.push(row);
    } else {
      incomplete.push(row);
    }
  }

  return { complete, incomplete };
}

/**
 * The wire id of an incomplete event, when it carries one.
 *
 * @param row - The event as stored.
 * @returns Its id, or undefined.
 */
export function raspEventIdOf(row: unknown) {
  if (!row || typeof row !== 'object') {
    return undefined;
  }

  const eventId = new Map(Object.entries(row)).get('eventId');

  return typeof eventId === 'string' && eventId.length > 0 ? eventId : undefined;
}

/** What a reaction means on the device, each a status the chips colour. */
type RaspReaction = Extract<RaspStatus, 'closed' | 'blocked' | 'warned' | 'monitoring'>;

/** The reactions a policy can apply, as the wire names them, and what each one means. */
const REACTIONS: Partial<Record<string, RaspReaction>> = {
  TERMINATE: 'closed',
  RESTRICT: 'blocked',
  WARN: 'warned',
  LOG: 'monitoring',
};

/**
 * What the device did about an event: the app closed, the action blocked, the
 * member warned, or only a report (Monitoring). An action the wire does not
 * define reads as it was sent, on the neutral chip.
 *
 * @param action - The event's action, as the wire spells it.
 * @returns The chip's status and label.
 */
export function raspReactionOf(action: string): { status: RaspStatus; label: string } {
  const status = REACTIONS[action.toUpperCase()];

  return status
    ? { status, label: akMT(`rasp.threats.reaction.${status}`) }
    : { status: 'off', label: action.toLowerCase() };
}
