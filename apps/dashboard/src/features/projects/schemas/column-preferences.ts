import { z } from 'zod';

/**
 * The table layout as `localStorage` holds it, keyed by column field.
 *
 * Only what the reader can change is stored. Everything else about a column is
 * declared in code, so a column that gains a header or a width picks it up
 * rather than being pinned to whatever was stored the last time.
 */
export const storedColumnPreferencesSchema = z.record(
  z.string(),
  z.object({
    selected: z.boolean().optional(),
    order: z.number().optional(),
    width: z.number().optional(),
    minWidth: z.number().optional(),
  })
);

export type StoredColumnPreferences = z.infer<typeof storedColumnPreferencesSchema>;

/** Which of the two listings a project is drawn in, as `localStorage` holds it. */
export const projectViewTypeSchema = z.enum(['card', 'list']);

export type ProjectViewType = z.infer<typeof projectViewTypeSchema>;
