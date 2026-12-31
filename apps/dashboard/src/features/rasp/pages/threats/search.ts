import { z } from 'zod';
import { RASP_THREAT_RANGES, RASP_THREAT_SEVERITIES } from '@irene/api/services/rasp';

/** The two lists of an app's Threats tab. */
export const RASP_APP_THREAT_VIEWS = ['events', 'devices'] as const;

/** A name or an ID an address may carry. */
const text = (length: number) => z.string().max(length).optional().catch(undefined);

/**
 * What the address of Threat Center, and of an app's own detections, may carry,
 * so a link reproduces the investigation. A value out of range is dropped.
 */
export const raspThreatsSearch = z.object({
  range: z.enum(RASP_THREAT_RANGES).optional().catch(undefined),
  app: text(255),
  platform: text(16),
  severity: z.enum(RASP_THREAT_SEVERITIES).optional().catch(undefined),
  detection: text(64),
  query: z.coerce.string().max(128).optional().catch(undefined),

  /* Which list an app's Threats tab shows. */
  view: z.enum(RASP_APP_THREAT_VIEWS).optional().catch(undefined),

  /* The page of the list, and the moment its first page was read. */
  limit: z.number().int().positive().max(100).optional().catch(undefined),
  offset: z.number().int().nonnegative().optional().catch(undefined),
  until: text(64),

  /* What the drawer is open on. */
  event: z.coerce.string().max(64).optional().catch(undefined),
  device: text(64),
  pattern: text(400),
});

/** What the address of a page of detections says. */
export type RaspThreatsSearch = z.infer<typeof raspThreatsSearch>;
