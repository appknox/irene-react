import { z } from 'zod';

import { akMT } from '@irene/translations/intl';
import { createAkFormField } from '@irene/ui/ak-form/helpers';

/**
 * What a scenario carries before it can be added.
 *
 * Built by a function so its messages resolve in the account's own language.
 *
 * @returns The schema.
 */
export const buildAddScenarioSchema = () =>
  z.object({
    name: z.string().trim().min(1, akMT('dastAutomation.enterScenarioName')),
    isActive: z.boolean(),
  });

/** What the add-scenario form holds. */
export type AddScenarioSchema = z.infer<ReturnType<typeof buildAddScenarioSchema>>;

/** The add-scenario form's own field, so a name is checked against the schema above. */
export const AddScenarioFormField = createAkFormField<AddScenarioSchema>();

/**
 * What renaming a scenario carries.
 *
 * @returns The schema.
 */
export const buildRenameScenarioSchema = () =>
  z.object({
    name: z.string().trim().min(1, akMT('dastAutomation.enterScenarioName')),
  });

/** What the rename form holds. */
export type RenameScenarioSchema = z.infer<ReturnType<typeof buildRenameScenarioSchema>>;

/** The rename form's own field, so a name is checked against the schema above. */
export const RenameScenarioFormField = createAkFormField<RenameScenarioSchema>();
