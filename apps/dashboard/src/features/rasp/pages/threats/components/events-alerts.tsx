import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import { raspEventIdOf } from '../utils';

/** Props for `RaspEventsAlerts`. */
interface RaspEventsAlertsProps {
  incomplete: unknown[];
  isLinkedEventIncomplete: boolean;
  linkedEventError: unknown;
}

/**
 * The Events tab's page-level notes: what Monitoring means, how many stored
 * events of the page lack the fields a threat is shown with (with their ids,
 * on request), and why the event a link named is not shown.
 *
 * @param props.incomplete - The events of the page that lack a field, as stored.
 * @param props.isLinkedEventIncomplete - Whether the event a link named lacks a field.
 * @param props.linkedEventError - Why the event a link named was refused, if it was.
 */
export function RaspEventsAlerts({
  incomplete,
  isLinkedEventIncomplete,
  linkedEventError,
}: Readonly<RaspEventsAlertsProps>) {
  return (
    <>
      <AkAlert variant="info" data-test-rasp-monitoring-note>
        <AkAlertDescription>{akMT('rasp.threats.events.monitoringNote')}</AkAlertDescription>
      </AkAlert>

      {incomplete.length > 0 && (
        <AkAlert variant="warning" role="status" data-test-rasp-incomplete-events>
          <AkAlertDescription>
            {akMT('rasp.threats.events.incomplete', { count: incomplete.length })}

            <details>
              <summary className="cursor-pointer">
                {akMT('rasp.threats.events.showIncomplete')}
              </summary>

              <ul className="font-mono">
                {incomplete.map((row, index) => (
                  <li key={raspEventIdOf(row) ?? `unavailable-${index}`}>
                    {raspEventIdOf(row) ?? akMT('rasp.threats.events.idUnavailable')}
                  </li>
                ))}
              </ul>
            </details>
          </AkAlertDescription>
        </AkAlert>
      )}

      {incomplete.length === 0 && isLinkedEventIncomplete && (
        <AkAlert variant="warning" role="status" data-test-rasp-incomplete-linked-event>
          <AkAlertDescription>{akMT('rasp.threats.events.linkedIncomplete')}</AkAlertDescription>
        </AkAlert>
      )}

      {Boolean(linkedEventError) && (
        <AkAlert variant="error" data-test-rasp-linked-event-refused>
          <AkAlertDescription>
            {akMT('rasp.threats.events.linkedRefused', {
              refusal: raspRefusalText(linkedEventError),
            })}
          </AkAlertDescription>
        </AkAlert>
      )}
    </>
  );
}
