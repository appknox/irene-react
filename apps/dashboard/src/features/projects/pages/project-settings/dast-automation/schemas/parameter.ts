import { z } from 'zod';
import { akMT } from '@irene/translations/intl';

/**
 * What one scan parameter carries before it can be added.
 *
 * Neither field is trimmed, because a parameter is sent as it is typed.
 *
 * Built by a function so its messages resolve in the account's own language.
 *
 * @returns The schema.
 */
export const buildAddParameterSchema = () =>
  z.object({
    type: z.string().min(1, akMT('dastAutomation.enterType')),
    value: z.string().min(1, akMT('dastAutomation.enterType')),
  });

/** What the add-parameter form holds. */
export type AddParameterSchema = z.infer<ReturnType<typeof buildAddParameterSchema>>;
