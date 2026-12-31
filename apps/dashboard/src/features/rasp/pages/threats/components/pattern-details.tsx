import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDrawerBody, AkDrawerFooter } from '@irene/ui/ak-drawer';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspThreatPattern } from '@irene/api/services/rasp';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { osName, raspDetectionName } from '@/features/rasp/pages/threats/utils';
import { formatRaspCount } from '@/features/rasp/utils/format';

import { useThreatsSearch } from '../use-threats-search';
import { DetailsSection } from './details-parts';
import { SeverityPill } from './severity-pill';

/**
 * One rise of the last 24 hours: its numbers, and what most of its devices
 * share. It says what is shared and never why, which the events cannot tell.
 *
 * @param props.pattern - The pattern.
 */
export function PatternDetails({ pattern }: Readonly<{ pattern: ApiRaspThreatPattern }>) {
  const { search } = useThreatsSearch();
  const name = raspDetectionName(pattern.detection);
  const none = akMT('rasp.threats.patterns.nothingShared');

  const facts = [
    { id: 'app', label: akMT('rasp.threats.patterns.app'), value: pattern.appId },
    {
      id: 'events',
      label: akMT('rasp.threats.patterns.events'),
      value: formatRaspCount(pattern.events),
    },
    {
      id: 'devices',
      label: akMT('rasp.threats.patterns.devices'),
      value: formatRaspCount(pattern.devices),
    },
    {
      id: 'blocked',
      label: akMT('rasp.threats.patterns.blocked'),
      value:
        pattern.blockedShare === null
          ? akMT('rasp.threats.summary.unknown')
          : akMT('rasp.threats.percent', { value: Math.round(pattern.blockedShare) }),
    },
    {
      id: 'started',
      label: akMT('rasp.threats.patterns.started'),
      value: <RaspTimestamp iso={pattern.startedAt} />,
    },
    {
      id: 'sharedVersion',
      label: akMT('rasp.threats.patterns.sharedVersion'),
      value: pattern.appVersion ?? none,
    },
    {
      id: 'sharedModel',
      label: akMT('rasp.threats.patterns.sharedModel'),
      value:
        [pattern.model, osName(pattern.platform, pattern.osVersion)].filter(Boolean).join(' · ') ||
        none,
    },
    { id: 'detectedBy', label: akMT('rasp.threats.patterns.detectedBy'), value: name },
  ];

  return (
    <>
      <AkDrawerBody className="flex flex-col gap-5">
        <div className="flex flex-col items-start gap-2">
          <AkTypography tag="h2" variant="h5" breakWord>
            {name}
          </AkTypography>

          <SeverityPill severity={pattern.severity} />
        </div>

        <RaspKeyValues rows={facts} />

        <DetailsSection title={akMT('rasp.threats.patterns.looksLike')}>
          <AkTypography>
            {akMT('rasp.threats.patterns.description', { devices: pattern.devices, name })}
          </AkTypography>
        </DetailsSection>
      </AkDrawerBody>

      <AkDrawerFooter>
        <AkButton asChild>
          <AkRouterLink
            to="/dashboard/rasp/threats/events"
            search={{ range: search.range, app: pattern.appId, detection: pattern.detection }}
          >
            {akMT('rasp.threats.patterns.viewEvents')}
          </AkRouterLink>
        </AkButton>
      </AkDrawerFooter>
    </>
  );
}
