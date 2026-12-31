import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';

/** Says that rasp-api sends no report yet, so nobody waits for an email. */
export const NotEmailedNotice = () => (
  <AkAlert variant="info" data-test-rasp-reports-not-emailed>
    <AkAlertDescription>{akMT('rasp.reports.notEmailed')}</AkAlertDescription>
  </AkAlert>
);
