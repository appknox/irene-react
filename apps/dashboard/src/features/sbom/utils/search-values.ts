import { z } from 'zod';

/** A number in an address; one it could not be read as is left out, so the page opens on its default. */
export const numberOf = z.coerce.number().optional().catch(undefined);

/** A text in an address, which is read as JSON, so one of digits or `true` arrives as a number or a boolean. */
export const textOf = z
  .union([z.string(), z.number(), z.boolean()])
  .transform(String)
  .optional()
  .catch(undefined);
