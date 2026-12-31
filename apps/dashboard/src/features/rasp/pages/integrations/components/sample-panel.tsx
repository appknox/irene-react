import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkCodeBlock } from '@irene/ui/ak-code-block';
import { AkDrawerBody, AkDrawerFooter } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';

import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { DetailsSection } from '@/features/rasp/pages/threats/components/details-parts';
import { raspIntegrationSampleOptions } from '@/features/rasp/queries/integrations';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';

import { SidePanel } from './side-panel';

/** The headers and the body, read while the panel is open. */
function Sample({ integrationId }: Readonly<{ integrationId: string }>) {
  const sample = useQuery(raspIntegrationSampleOptions(useRaspOrganizationId(), integrationId));

  const { copy } = useCopyToClipboard({
    successMessage: akMT('rasp.integrations.done.sampleCopied'),
  });

  if (sample.isPending) {
    return <RaspLoadingState label={akMT('rasp.integrations.sample.loading')} rows={8} />;
  }

  if (!sample.data) {
    return <RaspErrorState error={sample.error} onRetry={() => void sample.refetch()} />;
  }

  const headers = Object.entries(sample.data.headers);

  return (
    <>
      <AkTypography variant="body2" color="textSecondary">
        {akMT('rasp.integrations.sample.text')}
      </AkTypography>

      {headers.length > 0 && (
        <DetailsSection title={akMT('rasp.integrations.sample.headers')}>
          <dl className="flex flex-col gap-2">
            {headers.map(([header, value]) => (
              <div key={header}>
                <dt className="font-mono text-sm">{header}</dt>

                <AkTypography tag="dd" variant="body2" color="textSecondary" breakWord>
                  {value}
                </AkTypography>
              </div>
            ))}
          </dl>
        </DetailsSection>
      )}

      <DetailsSection title={akMT('rasp.integrations.sample.body')}>
        <AkCodeBlock
          code={JSON.stringify(sample.data.body, null, 2)}
          copyLabel={akMT('rasp.integrations.sample.copy')}
          onCopy={(text) => void copy(text)}
        />
      </DetailsSection>
    </>
  );
}

/** Props for `SamplePanel`. */
interface SamplePanelProps {
  isOpen: boolean;
  integrationId: string;
  onClose: () => void;
}

/**
 * The panel with a made-up event in the form an integration gets it.
 *
 * @param props.isOpen - Whether it is open.
 * @param props.integrationId - The integration.
 * @param props.onClose - Called when it is closed.
 */
export const SamplePanel = ({ isOpen, integrationId, onClose }: Readonly<SamplePanelProps>) => (
  <SidePanel isOpen={isOpen} title={akMT('rasp.integrations.sample.title')} onClose={onClose}>
    <AkDrawerBody className="flex flex-col gap-4">
      <Sample integrationId={integrationId} />
    </AkDrawerBody>

    <AkDrawerFooter>
      <AkButton onClick={onClose}>{akMT('close')}</AkButton>
    </AkDrawerFooter>
  </SidePanel>
);
