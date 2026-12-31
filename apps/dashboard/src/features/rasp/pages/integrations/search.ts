import { z } from 'zod';
import { RASP_DELIVERY_STATUSES } from '@irene/api/services/rasp';

/** How many rows a page of deliveries may hold; the first is what the list opens with. */
export const RASP_DELIVERIES_PAGE_SIZES = [10, 25, 50];

/**
 * What the address of an integration's page may carry: the tab, and the filter
 * and the page of its deliveries. A value out of range is dropped.
 */
export const raspIntegrationSearch = z.object({
  tab: z.enum(['deliveries']).optional().catch(undefined),
  status: z.enum(RASP_DELIVERY_STATUSES).optional().catch(undefined),
  limit: z.number().int().positive().max(50).optional().catch(undefined),
  offset: z.number().int().nonnegative().max(10_000).optional().catch(undefined),
});

/** What the address of an integration's page says. */
export type RaspIntegrationSearch = z.infer<typeof raspIntegrationSearch>;
