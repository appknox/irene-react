import { z } from 'zod';

import { akMT } from '@irene/translations/intl';
import { createAkFormField } from '@irene/ui/ak-form/helpers';

/**
 * What an override carries before it can be saved.
 *
 * The severity is held as a string because that is what the select reads and
 * writes; it is turned back into a number on submit.
 *
 * Built by a function so its messages resolve in the account's own language.
 *
 * @returns The schema.
 */
export const buildOverrideFormSchema = () =>
  z.object({
    risk: z.string().min(1, akMT('editOverrideVulnerability.selectTheSeverity')),
    criteria: z.string().min(1, akMT('editOverrideVulnerability.selectACriteria')),
    comment: z.string().trim().min(1, akMT('editOverrideVulnerability.emptyReasonErrorText')),
  });

/** What the override form holds. */
export type OverrideFormSchema = z.infer<ReturnType<typeof buildOverrideFormSchema>>;

/** The form's own field, so a name is checked against the schema above. */
export const OverrideFormField = createAkFormField<OverrideFormSchema>();
