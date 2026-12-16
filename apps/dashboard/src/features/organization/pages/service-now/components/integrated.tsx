import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkTypography } from '@irene/ui/ak-typography';

import { AutoPush } from './auto-push';

interface IntegratedProps {
  instanceUrl: string;
  username: string;
  tableName: string;
  autoPush: boolean;
}

/**
 * One detail of the connection, under the name it is held by.
 *
 * @param props.title - What the detail is called.
 * @param props.value - The detail itself.
 * @returns The pair, stacked as irene stacks them.
 */
function ConnectionDetail({ title, value }: Readonly<{ title: string; value: string }>) {
  return (
    <div className="flex flex-col gap-0.5">
      <AkTypography variant="subtitle2">{title}</AkTypography>

      <AkTypography color="textSecondary">{value}</AkTypography>
    </div>
  );
}

/**
 * The connected instance, as it stands.
 *
 * Nothing here is changeable: the password is held by the server once sent, so
 * changing any of it means connecting again.
 *
 * @param props.instanceUrl - The instance the organization is connected to.
 * @param props.username - The account it connects as.
 * @param props.tableName - The table items are raised in, under the name it is shown by.
 * @param props.autoPush - Whether findings are pushed as scans finish.
 */
export function ServiceNowIntegrated({
  instanceUrl,
  username,
  tableName,
  autoPush,
}: Readonly<IntegratedProps>) {
  return (
    <div className="flex flex-col" data-test-service-now-integrated>
      <div className="flex flex-col gap-2.75 px-7 py-5.25">
        <AkTypography tag="h2" variant="h6">
          {akMT('serviceNow.connectedAccount')}
        </AkTypography>

        <div className="flex flex-col gap-1.75">
          <ConnectionDetail title={akMT('instanceURL')} value={instanceUrl} />

          <ConnectionDetail title={akMT('username')} value={username} />
        </div>
      </div>

      <AkDivider color="dark" />

      <div className="px-7 py-5.25">
        <AutoPush checked={autoPush} isDisabled />
      </div>

      <AkDivider color="dark" />

      <div className="flex flex-col gap-1 px-7 py-5.25">
        <AkTypography tag="h2" variant="h6">
          {akMT('serviceNow.serviceNowTable')}
        </AkTypography>

        <AkTypography color="textSecondary" data-test-service-now-table-name>
          {tableName}
        </AkTypography>
      </div>
    </div>
  );
}
