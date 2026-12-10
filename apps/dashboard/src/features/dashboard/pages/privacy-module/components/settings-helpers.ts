import type { ApiPrivacySetting } from '@irene/api/services/privacy';

import { PII_TYPE_LABELS } from './pii-type-labels';

/** A change the reader has made but not saved, keyed by the parameter the scan reads. */
export type PrivacySettingsDraft = Record<string, boolean | string[] | undefined>;

/**
 * Turns one switch on or off in the draft.
 *
 * A switch moved back to where it started is dropped rather than recorded as a
 * change, so the save button reads the draft alone to know whether anything is
 * pending.
 *
 * @param draft - The changes so far.
 * @param key - The parameter the switch sets.
 * @param value - Where the switch now stands.
 * @returns The draft with that switch accounted for.
 */
export function toggleDraftSetting(
  draft: PrivacySettingsDraft,
  key: string,
  value?: boolean
): PrivacySettingsDraft {
  if (key in draft) {
    const rest = { ...draft };

    delete rest[key];

    return rest;
  }

  return { ...draft, [key]: value };
}

/**
 * Records a list in the draft, or drops it where it matches what was saved.
 *
 * @param draft - The changes so far.
 * @param key - The field the list belongs to.
 * @param next - The list as it now stands.
 * @param saved - The list as the server last returned it.
 * @returns The draft with that list accounted for.
 */
export function setDraftList(
  draft: PrivacySettingsDraft,
  key: string,
  next: string[],
  saved: string[]
): PrivacySettingsDraft {
  const rest = { ...draft };

  delete rest[key];

  const normalise = (list: string[]) => [...list].sort((a, b) => a.localeCompare(b)).join('\0');

  return normalise(next) === normalise(saved) ? rest : { ...rest, [key]: next };
}

/**
 * The country a server-location switch is about.
 *
 * @param setting - The switch, named `geo_<code>`.
 * @returns The two-letter country code, upper case.
 */
export const geoSettingCountryCode = (setting: ApiPrivacySetting) =>
  setting.settings_parameter.replace('geo_', '').toUpperCase();

/**
 * How one personal-data switch reads.
 *
 * The API names a switch `pii_<something>`; the translations hold a name for
 * it, and a wider `global<Something>` name where the same kind of data is
 * recognised the world over. The wider name wins where there is one.
 *
 * @param setting - The switch, named `pii_<something>`.
 * @returns What it is called, and whether its name is the global one.
 */
export function piiSettingLabel(setting: ApiPrivacySetting) {
  const camel = setting.settings_parameter
    .replace(/^pii_/, '')
    .replace(/_([a-z])/g, (_match, letter: string) => letter.toUpperCase());

  const globalKey = `global${camel.charAt(0).toUpperCase()}${camel.slice(1)}`;
  const globalLabel = PII_TYPE_LABELS[globalKey];

  return {
    isGlobal: globalLabel !== undefined,
    label: globalLabel ?? PII_TYPE_LABELS[camel] ?? setting.settings_parameter,
  };
}
