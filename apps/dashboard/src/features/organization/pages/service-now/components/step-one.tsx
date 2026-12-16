import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkInput } from '@irene/ui/ak-input';

import { ServiceNowFormField } from '../../integrations/schemas/integration-forms';
import { AutoPush } from './auto-push';

interface StepOneProps {
  autoPush: boolean;
  onAutoPushChange: (checked: boolean) => void;
}

/**
 * The first step: the instance, the account on it, and its password.
 *
 * Saving the step sends these on their own, so the credentials are checked
 * before a table is asked for.
 *
 * @param props.autoPush - Whether findings are pushed as scans finish.
 * @param props.onAutoPushChange - Called with the new setting.
 */
export function ServiceNowStepOne({ autoPush, onAutoPushChange }: Readonly<StepOneProps>) {
  return (
    <div className="flex flex-col">
      <div className="px-7 py-5.25">
        <div className="flex max-w-120 flex-col gap-3.5">
          <ServiceNowFormField name="instanceUrl" label={akMT('instanceURL')}>
            <AkInput
              placeholder={akMT('serviceNow.enterInstanceURL')}
              data-test-service-now-instance-url
            />
          </ServiceNowFormField>

          <ServiceNowFormField name="username" label={akMT('username')}>
            <AkInput placeholder={akMT('enterUsername')} data-test-service-now-username />
          </ServiceNowFormField>

          <ServiceNowFormField name="password" label={akMT('password')}>
            <AkInput
              type="password"
              autoComplete="service-now-detail-password"
              placeholder={akMT('enterPassword')}
              data-test-service-now-password
            />
          </ServiceNowFormField>
        </div>
      </div>

      <AkDivider color="dark" />

      <div className="px-7 py-5.25">
        <AutoPush checked={autoPush} onChange={onAutoPushChange} />
      </div>
    </div>
  );
}
