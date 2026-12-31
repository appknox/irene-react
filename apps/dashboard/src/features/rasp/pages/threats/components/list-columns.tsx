import { akMT } from '@irene/translations/intl';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import type { ApiRaspThreatDevice, ApiRaspThreatEvent } from '@irene/api/services/rasp';

import {
  formatThreatTime,
  osName,
  RASP_RESPONSE_STATUS,
  raspDetectionName,
} from '@/features/rasp/pages/threats/utils';

import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { formatRaspCompactCount } from '@/features/rasp/utils/format';

import {
  CutText,
  DetailsButton,
  DetailsPlaceholder,
  DeviceText,
  PillPlaceholder,
} from './table-cells';

import { SeverityPill } from './severity-pill';

const event = createAkTableColumns<ApiRaspThreatEvent>();

/**
 * The columns of the Events table, each with its own placeholder.
 *
 * @param onOpen - Opens the event whose `id` it is given.
 * @param options.withApp - Whether to name each row's app; off on an app's own page.
 * @returns The columns.
 */
export const eventColumns = (onOpen: (id: string) => void, { withApp = true } = {}) =>
  event.columns([
    event.accessor('receivedAt', {
      header: () => akMT('rasp.threats.events.detectedOn'),
      meta: { width: '13%' },
      cell: ({ getValue }) => <span title={getValue()}>{formatThreatTime(getValue())}</span>,
    }),

    event.accessor('detection', {
      header: () => akMT('rasp.threats.events.detection'),
      meta: { width: '20%' },
      cell: ({ getValue }) => <CutText text={raspDetectionName(getValue())} />,
    }),

    event.accessor('severity', {
      header: () => akMT('rasp.threats.events.severity'),
      meta: { width: '10%', placeholder: PillPlaceholder },
      cell: ({ getValue }) => <SeverityPill severity={getValue()} />,
    }),

    ...(withApp
      ? [
          event.accessor('appId', {
            header: () => akMT('rasp.threats.events.app'),
            meta: { width: '21%' },
            cell: ({ getValue }) => <CutText text={getValue()} />,
          }),
        ]
      : []),

    event.accessor('model', {
      header: () => akMT('rasp.threats.events.device'),
      meta: { width: '16%' },
      cell: ({ row: { original } }) => (
        <DeviceText model={original.model} os={osName(original.platform, original.osVersion)} />
      ),
    }),

    event.accessor('response', {
      header: () => akMT('rasp.threats.events.response'),
      meta: { width: '12%', placeholder: PillPlaceholder },
      cell: ({ getValue }) => (
        <RaspStatusChip
          status={RASP_RESPONSE_STATUS[getValue()]}
          label={akMT(`rasp.threats.response.${getValue()}`)}
        />
      ),
    }),

    event.display({
      id: 'details',
      header: () => akMT('rasp.threats.events.details'),
      meta: { width: '8%', placeholder: DetailsPlaceholder },
      cell: ({ row: { original } }) => (
        <DetailsButton
          label={akMT('rasp.threats.events.open', {
            name: raspDetectionName(original.detection),
            time: formatThreatTime(original.receivedAt),
          })}
          onClick={() => onOpen(original.id)}
        />
      ),
    }),
  ]);

const device = createAkTableColumns<ApiRaspThreatDevice>();

/**
 * The columns of the Devices table, each with its own placeholder.
 *
 * @param onOpen - Opens the device whose `id` it is given.
 * @param options.withApp - Whether to name each row's app; off on an app's own page.
 * @returns The columns.
 */
export const deviceColumns = (onOpen: (id: string) => void, { withApp = true } = {}) =>
  device.columns([
    device.accessor('installId', {
      header: () => akMT('rasp.threats.devices.installId'),
      meta: { width: '18%' },
      cell: ({ row: { original } }) => (
        <span className="flex min-w-0 flex-col items-start gap-0.5">
          <span className="w-full">
            <CutText text={original.installId} mono />
          </span>

          {original.blocked && (
            <RaspStatusChip status="blocked" label={akMT('rasp.threats.devices.blocked')} />
          )}
        </span>
      ),
    }),

    ...(withApp
      ? [
          device.accessor('appId', {
            header: () => akMT('rasp.threats.devices.app'),
            meta: { width: '18%' },
            cell: ({ getValue }) => <CutText text={getValue()} />,
          }),
        ]
      : []),

    device.accessor('model', {
      header: () => akMT('rasp.threats.devices.device'),
      meta: { width: '15%' },
      cell: ({ row: { original } }) => (
        <DeviceText model={original.model} os={osName(original.platform, original.osVersion)} />
      ),
    }),

    device.accessor('topDetection', {
      header: () => akMT('rasp.threats.devices.topDetection'),
      meta: { width: '16%' },
      cell: ({ getValue }) => <CutText text={raspDetectionName(getValue())} />,
    }),

    device.accessor('events', {
      header: () => akMT('rasp.threats.devices.events'),
      meta: { width: '8%' },
      cell: ({ getValue }) => formatRaspCompactCount(getValue()),
    }),

    device.accessor('lastSeenAt', {
      header: () => akMT('rasp.threats.devices.lastSeen'),
      meta: { width: '11%' },
      cell: ({ getValue }) => <span title={getValue()}>{formatThreatTime(getValue())}</span>,
    }),

    device.accessor('risk', {
      header: () => akMT('rasp.threats.devices.risk'),
      meta: { width: '6%' },
      cell: ({ getValue }) => <strong>{getValue()}</strong>,
    }),

    device.display({
      id: 'details',
      header: () => akMT('rasp.threats.devices.details'),
      meta: { width: '8%', placeholder: DetailsPlaceholder },
      cell: ({ row: { original } }) => (
        <DetailsButton
          label={akMT('rasp.threats.devices.open', { id: original.installId })}
          onClick={() => onOpen(original.id)}
        />
      ),
    }),
  ]);
