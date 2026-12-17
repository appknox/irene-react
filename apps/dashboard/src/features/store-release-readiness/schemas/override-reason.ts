import { z } from 'zod';
import { createAkFormField } from '@irene/ui/ak-form/helpers';

/**
 * Why a failed finding is being overridden. Built per render, as every form's
 * schema is.
 *
 * The reason is trimmed, and one of only spaces is refused, so "Yes, ignore"
 * stays disabled until there is something to send. No message is shown for
 * it: the disabled button is the whole answer.
 *
 * @returns The schema.
 */
export const buildOverrideReasonSchema = () =>
  z.object({
    comment: z.string().trim().min(1),
  });

export type OverrideReasonFormSchema = z.infer<ReturnType<typeof buildOverrideReasonSchema>>;

/** The field the override form is built from, bound to the schema above. */
export const OverrideReasonFormField = createAkFormField<OverrideReasonFormSchema>();
