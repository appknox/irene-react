import dayjs from 'dayjs';

import {
  RASP_DELIVERY_STATUSES,
  type ApiRaspDeliveryRow,
  type ApiRaspIntegrationAnswer,
  type ApiRaspIntegrationFilters,
  type ApiRaspIntegrationRow,
  type ApiRaspIntegrationSummary,
  type RaspDeliveryStatus,
  type RaspIntegrationStatus,
} from '@irene/api/services/rasp';

import { akMT } from '@irene/translations/intl';
import { cn } from '@irene/ui/cn';

import { raspRefusalText, readRaspRefusal } from '@/features/rasp/utils/refusal';
import type { RaspStatus } from '@/features/rasp/components/rasp-status-chip';
import type { ChartBarData } from '@/features/rasp/pages/threats/components/stacked-chart';

/** The longest name, address, token and index rasp-api takes. */
export const LONGEST = { name: 128, address: 512, token: 256, index: 128 };

/** What a new integration sends: every detection of every app. */
export const EVERYTHING: ApiRaspIntegrationFilters = {
  appIds: [],
  minSeverity: 'low',
  includeIds: true,
};

/** The chip of an integration's status. */
export const INTEGRATION_CHIP: Record<RaspIntegrationStatus, RaspStatus> = {
  active: 'ok',
  failing: 'blocked',
  paused: 'off',
};

/** The chip of a delivery's status. */
export const DELIVERY_CHIP: Record<RaspDeliveryStatus, RaspStatus> = {
  delivered: 'ok',
  waiting: 'monitoring',
  failed: 'blocked',
};

/** The fill of a delivery's status in the chart. */
export const DELIVERY_FILL: Record<RaspDeliveryStatus, string> = {
  delivered: cn('bg-success'),
  waiting: cn('bg-info'),
  failed: cn('bg-danger'),
};

/**
 * Sorts the integrations into the one Splunk, the webhooks, and those only the
 * old console could add, which still get events.
 *
 * @param rows - Every integration, oldest first.
 * @returns The three groups.
 */
export function groupIntegrations(rows: ApiRaspIntegrationRow[]) {
  const splunk = rows.find(({ kind }) => kind === 'splunk');

  return {
    splunk,
    webhooks: rows.filter(({ kind }) => kind === 'webhook'),
    others: rows.filter((row) => row.kind !== 'webhook' && row !== splunk),
  };
}

/**
 * The one status of several webhooks: failing when any is, paused when all are.
 *
 * @param webhooks - The webhooks.
 * @returns The status, undefined when there are none.
 */
export function webhooksStatus(
  webhooks: Array<Pick<ApiRaspIntegrationRow, 'status'>>
): RaspIntegrationStatus | undefined {
  if (webhooks.length === 0) {
    return undefined;
  }

  if (webhooks.some(({ status }) => status === 'failing')) {
    return 'failing';
  }

  return webhooks.every(({ status }) => status === 'paused') ? 'paused' : 'active';
}

/** The kinds an integration of the old console may have. */
const OLD_KINDS = ['splunk', 'sentinel', 'slack', 'kafka', 'rabbitmq'] as const;

/** A kind's name; one this console does not know reads as rasp-api spells it. */
export function kindName(kind: string) {
  const known = OLD_KINDS.find((name) => name === kind);

  return known ? akMT(`rasp.integrations.others.kinds.${known}`) : kind;
}

/** What an integration is called: Splunk, or the name it was given. */
export const integrationName = ({ kind, name }: Pick<ApiRaspIntegrationRow, 'kind' | 'name'>) =>
  kind === 'splunk' ? akMT('rasp.integrations.splunk.name') : name || kindName(kind);

/** Whether a text is an address events could go to. rasp-api checks the host itself. */
export function isHttpsAddress(text: string) {
  try {
    const { protocol, hostname } = new URL(text);

    return protocol === 'https:' && Boolean(hostname);
  } catch {
    return false;
  }
}

/** Splits an address after its host, where a long one may break. */
export function splitAddress(address: string) {
  const [, host = address, path = ''] = /^(https:\/\/[^/]+)(\/.*)?$/.exec(address) ?? [];

  return { host, path };
}

/** What became of an event, as the console counts it. */
export function deliveryStatus(state: ApiRaspDeliveryRow['state']): RaspDeliveryStatus {
  if (state === 'pending') {
    return 'waiting';
  }

  return state === 'delivered' ? 'delivered' : 'failed';
}

/** The kinds of failure rasp-api names. */
const FAILURES = [
  'token-refused',
  'sink-refused',
  'sink-unreachable',
  'sink-timeout',
  'sink-paused',
  'queue-full',
  'retention-expired',
  'replayed',
] as const;

/**
 * Puts a receiver's answer in words. What it said is never shown, as it may
 * carry names and tokens; rasp-api sends its status and the kind of failure.
 *
 * @param answer - The status and the kind of failure.
 * @returns The answer, empty when there is none to tell of.
 */
export function answerText({ statusCode, errorClass }: ApiRaspIntegrationAnswer) {
  if (statusCode !== null) {
    return akMT('rasp.integrations.answer.status', { status: statusCode });
  }

  if (!errorClass) {
    return '';
  }

  const failure = FAILURES.find((name) => name === errorClass) ?? 'unknown';

  return akMT(`rasp.integrations.answer.${failure}`);
}

/** Says why rasp-api refused to save an integration. */
export function saveRefusalText(error: unknown) {
  switch (readRaspRefusal(error).reason) {
    case 'egress_refused':
      return akMT('rasp.integrations.form.errors.egressRefused');

    case 'changed_meanwhile':
      return akMT('rasp.integrations.form.errors.changedMeanwhile');

    case 'splunk_connected':
      return akMT('rasp.integrations.form.errors.splunkConnected');

    default:
      return raspRefusalText(error);
  }
}

/**
 * Turns the steps of an integration's last 24 hours into the chart's bars.
 *
 * @param slots - The steps, each two hours long, oldest first.
 * @returns A bar for each.
 */
export const summaryBars = (slots: ApiRaspIntegrationSummary['slots']): ChartBarData[] =>
  slots.map((slot) => {
    const from = dayjs(slot.start);

    return {
      id: slot.start,
      label: from.format('HH:mm'),
      span: `${from.format('D MMM HH:mm')} – ${from.add(2, 'hour').format('HH:mm')}`,
      counts: Object.fromEntries(RASP_DELIVERY_STATUSES.map((status) => [status, slot[status]])),
    };
  });
