import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription, AkAlertTitle } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkCodeBlock } from '@irene/ui/ak-code-block';
import { AkDrawerBody, AkDrawerFooter } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspIntegrationRow, ApiRaspIntegrationTest } from '@irene/api/services/rasp';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { formatRaspCount } from '@/features/rasp/utils/format';
import { raspRefusalText } from '@/features/rasp/utils/refusal';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';

import { answerText, integrationName } from '../utils';
import { FormError } from './form-error';
import { SidePanel } from './side-panel';
import type { RaspTestEvent } from '../use-test-event';

/** What the receiver answered, and in Splunk how to find the event. */
function TestResult({
  integration,
  result,
}: Readonly<{ integration: ApiRaspIntegrationRow; result: ApiRaspIntegrationTest }>) {
  const isSplunk = integration.kind === 'splunk';
  const name = integrationName(integration);

  const { copy } = useCopyToClipboard({
    successMessage: akMT('rasp.integrations.done.searchCopied'),
  });

  const failedText = isSplunk
    ? akMT('rasp.integrations.test.failedSplunkText')
    : akMT('rasp.integrations.test.failedText', { name });

  return (
    <>
      <AkAlert variant={result.ok ? 'success' : 'error'} data-test-rasp-test-result={result.ok}>
        <AkAlertTitle>
          {result.ok
            ? akMT('rasp.integrations.test.delivered')
            : akMT('rasp.integrations.test.failed')}
        </AkAlertTitle>

        <AkAlertDescription>
          {result.ok ? akMT('rasp.integrations.test.deliveredText', { name }) : failedText}
        </AkAlertDescription>
      </AkAlert>

      <RaspKeyValues
        rows={[
          {
            id: 'address',
            label: akMT('rasp.integrations.test.address'),
            value: integration.url,
          },
          { id: 'answer', label: akMT('rasp.integrations.test.answer'), value: answerText(result) },
          {
            id: 'took',
            label: akMT('rasp.integrations.test.took'),
            value: akMT('rasp.integrations.test.tookValue', { ms: formatRaspCount(result.tookMs) }),
          },
        ]}
      />

      {isSplunk && result.ok && (
        <section className="flex flex-col gap-2">
          <AkTypography tag="h3" variant="subtitle1">
            {akMT('rasp.integrations.test.find')}
          </AkTypography>

          <AkCodeBlock
            code={result.theSearch}
            copyLabel={akMT('rasp.integrations.test.copySearch')}
            onCopy={(text) => void copy(text)}
          />
        </section>
      )}
    </>
  );
}

/**
 * The panel that says how a test event went, and sends another.
 *
 * @param props.test - The page's test events, from `useTestEvent`.
 */
export function TestPanel({ test }: Readonly<{ test: RaspTestEvent }>) {
  const { integration, isOpen, call, start, close } = test;

  return (
    <SidePanel isOpen={isOpen} title={akMT('rasp.integrations.test.title')} onClose={close}>
      <AkDrawerBody className="flex flex-col gap-4">
        {call.isPending && <RaspLoadingState label={akMT('rasp.integrations.test.sending')} />}
        {call.isError && <FormError text={raspRefusalText(call.error)} />}
        {integration && call.data && <TestResult integration={integration} result={call.data} />}
      </AkDrawerBody>

      <AkDrawerFooter>
        <AkButton onClick={close}>{akMT('close')}</AkButton>

        <AkButton
          variant="outlined"
          color="neutral"
          disabled={call.isPending}
          onClick={() => integration && start(integration)}
        >
          {akMT('rasp.integrations.test.again')}
        </AkButton>
      </AkDrawerFooter>
    </SidePanel>
  );
}
