import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription, AkAlertTitle } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import type { ApiRaspIntegrationRow } from '@irene/api/services/rasp';

import { formatThreatTime } from '@/features/rasp/pages/threats/utils';

import { answerText, integrationName } from '../utils';

/** Who paused it and when: a member, one rasp-api cannot name, or rasp-api itself. */
function pausedText({ pausedAt, pausedBy }: ApiRaspIntegrationRow) {
  if (!pausedAt) {
    return akMT('rasp.integrations.pausedNote.unknown');
  }

  const time = formatThreatTime(pausedAt);

  if (pausedBy === null) {
    return akMT('rasp.integrations.pausedNote.itself', { time });
  }

  return pausedBy
    ? akMT('rasp.integrations.pausedNote.by', { name: pausedBy, time })
    : akMT('rasp.integrations.pausedNote.on', { time });
}

/** Props for `IntegrationNotes`. */
interface IntegrationNotesProps {
  integration: ApiRaspIntegrationRow;
  onViewFailed: () => void;
}

/**
 * Why an integration does not take events now: since when it fails and how it
 * answered, or who paused it. Nothing while it takes them.
 *
 * @param props.integration - The integration.
 * @param props.onViewFailed - Opens its failed deliveries.
 */
export function IntegrationNotes({ integration, onViewFailed }: Readonly<IntegrationNotesProps>) {
  const { status, failingSince, lastStatusCode, lastErrorClass } = integration;

  if (status === 'failing' && failingSince) {
    return (
      <AkAlert variant="error" data-test-rasp-integration-note="failing">
        <AkAlertTitle>
          {akMT('rasp.integrations.failingNote.title', {
            name: integrationName(integration),
            time: formatThreatTime(failingSince),
          })}
        </AkAlertTitle>

        <AkAlertDescription>
          <span>{answerText({ statusCode: lastStatusCode, errorClass: lastErrorClass })}</span>

          <AkButton variant="outlined" color="neutral" size="sm" onClick={onViewFailed}>
            {akMT('rasp.integrations.failingNote.view')}
          </AkButton>
        </AkAlertDescription>
      </AkAlert>
    );
  }

  if (status === 'paused') {
    return (
      <AkAlert variant="warning" data-test-rasp-integration-note="paused">
        <AkAlertTitle>{pausedText(integration)}</AkAlertTitle>

        <AkAlertDescription>{akMT('rasp.integrations.pausedNote.text')}</AkAlertDescription>
      </AkAlert>
    );
  }

  return null;
}
