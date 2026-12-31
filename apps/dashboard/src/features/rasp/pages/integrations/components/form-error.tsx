import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';

/** Why a panel's change was refused. What was filled in stays. */
export const FormError = ({ text }: Readonly<{ text: string }>) => (
  <AkAlert variant="error" data-test-rasp-integration-error>
    <AkAlertDescription>{text}</AkAlertDescription>
  </AkAlert>
);
