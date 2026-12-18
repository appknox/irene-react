import { getApiErrorPayload, getApiErrorStatus } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';

/** The body rasp-api refuses with: a machine-readable reason, and a sentence. */
interface RaspRefusalBody {
  reason?: unknown;
  detail?: unknown;
  error?: unknown;
}

/** A refusal as a page reports it. */
export interface RaspRefusal {
  status?: number;
  reason: string;
  detail: string;
}

/**
 * Reads why rasp-api refused a call: its status, its reason (the `license_*`
 * name of a licence verdict, for one) and its sentence. A failure that never
 * reached the server carries only the client's own message.
 *
 * @param error - Whatever the request rejected with.
 * @returns The status, reason and detail; the last two empty when absent.
 */
export function readRaspRefusal(error: unknown): RaspRefusal {
  const body = getApiErrorPayload<RaspRefusalBody>(error);
  const reason = typeof body?.reason === 'string' ? body.reason : '';
  const sentence = [body?.detail, body?.error].find((value) => typeof value === 'string');
  const fallback = !reason && error instanceof Error ? error.message : '';

  return {
    status: getApiErrorStatus(error),
    reason,
    detail: typeof sentence === 'string' ? sentence : fallback,
  };
}

/**
 * States a refusal in one line, its reason first and verbatim, so a licence
 * refusal names the exact `license_*` verdict rather than only its sentence.
 *
 * @param error - Whatever the request rejected with.
 * @returns `reason — detail`, whichever of the two exists, or a line saying neither did.
 */
export function raspRefusalText(error: unknown): string {
  const { reason, detail } = readRaspRefusal(error);

  if (reason && detail && detail !== reason) {
    return `${reason} — ${detail}`;
  }

  return reason || detail || akMT('rasp.common.refusalWithoutReason');
}
