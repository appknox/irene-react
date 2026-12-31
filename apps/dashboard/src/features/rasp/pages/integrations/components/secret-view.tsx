import { useMutation } from '@tanstack/react-query';

import { RaspService } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkCodeBlock } from '@irene/ui/ak-code-block';
import { AkDrawerBody, AkDrawerFooter } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspRefusalText } from '@/features/rasp/utils/refusal';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';

/** Props for `SecretView`. */
interface SecretViewProps {
  integrationId: string;
  secret: string;
  canTest: boolean;
  onDone: () => void;
}

/**
 * A webhook's new signing secret, the one time it is shown. Sending a test
 * event says how it went in a notification, so the secret stays in view.
 *
 * @param props.integrationId - The webhook.
 * @param props.secret - The secret.
 * @param props.canTest - Whether the webhook takes a test event; a paused one does not.
 * @param props.onDone - Called when the member has copied it.
 */
export function SecretView({ integrationId, secret, canTest, onDone }: Readonly<SecretViewProps>) {
  const organizationId = useRaspOrganizationId();

  const { copy } = useCopyToClipboard({
    successMessage: akMT('rasp.integrations.done.secretCopied'),
  });

  const test = useMutation({
    mutationFn: () => RaspService.testIntegration(organizationId, integrationId),
    onSuccess: ({ ok }) =>
      ok
        ? akNotify.success(akMT('rasp.integrations.done.tested'))
        : akNotify.error(akMT('rasp.integrations.done.testRefused')),
    onError: (error) => akNotify.error(raspRefusalText(error)),
  });

  return (
    <>
      <AkDrawerBody className="flex flex-col gap-4">
        <AkAlert variant="warning">
          <AkAlertDescription>{akMT('rasp.integrations.secret.copyNow')}</AkAlertDescription>
        </AkAlert>

        <AkCodeBlock
          code={secret}
          copyLabel={akMT('rasp.integrations.secret.copy')}
          onCopy={(text) => void copy(text)}
          data-test-rasp-signing-secret
        />

        <AkTypography variant="body2" color="textSecondary" breakWord>
          {akMT('rasp.integrations.secret.howTo')}
        </AkTypography>
      </AkDrawerBody>

      <AkDrawerFooter>
        <AkButton onClick={onDone}>{akMT('rasp.integrations.secret.done')}</AkButton>

        {canTest && (
          <AkButton
            variant="outlined"
            color="neutral"
            loading={test.isPending}
            onClick={() => test.mutate()}
          >
            {akMT('rasp.integrations.actions.test')}
          </AkButton>
        )}
      </AkDrawerFooter>
    </>
  );
}
