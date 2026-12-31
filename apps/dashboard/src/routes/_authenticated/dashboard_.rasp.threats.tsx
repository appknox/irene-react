import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { RASP_THREAT_RANGES, RASP_THREAT_SEVERITIES } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { RaspThreatCenterLayout } from '@/features/rasp';

/** A name or an ID an address may carry. */
const text = (length: number) => z.string().max(length).optional().catch(undefined);

/* Threat Center: its Overview, Events and Devices tabs, each a route of its own beneath it. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/threats')({
  staticData: { pageTitle: () => akMT('rasp.threats.title') },
  component: RaspThreatCenterLayout,

  /* What the investigation is narrowed to, so a link reproduces it; a value out of range is dropped. */
  validateSearch: z.object({
    range: z.enum(RASP_THREAT_RANGES).optional().catch(undefined),
    app: text(255),
    platform: text(16),
    severity: z.enum(RASP_THREAT_SEVERITIES).optional().catch(undefined),
    detection: text(64),
    query: z.coerce.string().max(128).optional().catch(undefined),

    /* The page of the list, and the moment its first page was read. */
    limit: z.number().int().positive().max(100).optional().catch(undefined),
    offset: z.number().int().nonnegative().optional().catch(undefined),
    until: text(64),

    /* What the drawer is open on. */
    event: z.coerce.string().max(64).optional().catch(undefined),
    device: text(64),
    pattern: text(400),
  }),
});
