import { akMT } from '@irene/translations/intl';
import type { RaspStatus } from '@/features/rasp/components/rasp-status-chip';

import type {
  ApiRaspLocaleTableRow,
  ApiRaspMessageEntryRow,
  ApiRaspPolicyAction,
  ApiRaspProfileRow,
  ApiRaspRiskComposition,
} from '@irene/api/services/rasp';

/** The four actions the device speaks, weakest first. */
export const RASP_POLICY_ACTIONS: readonly ApiRaspPolicyAction[] = [
  'LOG',
  'WARN',
  'RESTRICT',
  'TERMINATE',
];

/** The screen scope of a rule that applies everywhere; any other is sent as `screenScope`. */
export const RASP_ALL_SCREENS = 'all';

/** The screen scopes a rule may name, as the console it replaces offered them. */
export const RASP_SCREEN_SCOPES = [RASP_ALL_SCREENS, 'Payment'] as const;

/** How each action reads as a reaction: LOG is Monitoring, detected with no reaction. */
export const RASP_REACTION_STATUS: Record<ApiRaspPolicyAction, RaspStatus> = {
  LOG: 'monitoring',
  WARN: 'warned',
  RESTRICT: 'blocked',
  TERMINATE: 'closed',
};

/** One threat's rule as the member is drafting it. */
export interface RaspPolicyDraft {
  action: ApiRaspPolicyAction;
  scope: string;
  agreement: boolean;
  messageKey: string;
}

/** What a threat's rule is until the member touches it: monitoring, everywhere. */
export const RASP_DEFAULT_DRAFT: RaspPolicyDraft = {
  action: 'LOG',
  scope: RASP_ALL_SCREENS,
  agreement: false,
  messageKey: '',
};

/**
 * Whether a value is one of the four policy actions.
 *
 * @param value - Anything a document carries.
 * @returns True for LOG, WARN, RESTRICT and TERMINATE.
 */
const isPolicyAction = (value: unknown): value is ApiRaspPolicyAction =>
  RASP_POLICY_ACTIONS.some((action) => action === value);

/**
 * Reads an object member of a document as a record, or an empty one.
 *
 * @param value - The member.
 * @returns The member when it is a plain object, else an empty record.
 */
const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

/**
 * The action a live policy takes for one threat: its rule's action, else the
 * document's default action, else LOG.
 *
 * @param document - The live policy's document, or nothing when the app has none.
 * @param threatId - The threat.
 * @returns The action the device takes.
 */
export function raspLiveAction(
  document: Record<string, unknown> | null | undefined,
  threatId: string
): ApiRaspPolicyAction {
  const rule = asRecord(asRecord(document?.rules)[threatId]);

  if (isPolicyAction(rule.action)) {
    return rule.action;
  }

  return isPolicyAction(document?.defaultAction) ? document.defaultAction : 'LOG';
}

/**
 * Counts how many of some threats each action covers in a live policy.
 *
 * @param document - The live policy's document, or nothing.
 * @param threatIds - The threats to count.
 * @returns The count per action; every action is present.
 */
export function raspReactionCounts(
  document: Record<string, unknown> | null | undefined,
  threatIds: string[]
): Record<ApiRaspPolicyAction, number> {
  const counts: Record<ApiRaspPolicyAction, number> = {
    LOG: 0,
    WARN: 0,
    RESTRICT: 0,
    TERMINATE: 0,
  };

  for (const threatId of threatIds) {
    counts[raspLiveAction(document, threatId)] += 1;
  }

  return counts;
}

/**
 * Builds the rules of a publish from the drafts, as the console it replaces
 * built them: every drafted threat, a scope only when it is not all screens,
 * the two-source agreement and the message key only when set.
 *
 * @param drafts - The drafts, by threat id.
 * @returns The `rules` member of the policy document.
 */
export function raspDraftRules(drafts: Record<string, RaspPolicyDraft>) {
  const rules: Record<string, Record<string, unknown>> = {};

  for (const [threatId, draft] of Object.entries(drafts)) {
    rules[threatId] = {
      action: draft.action,
      ...(draft.scope !== RASP_ALL_SCREENS && { screenScope: [draft.scope] }),
      ...(draft.agreement && { requiresAgreement: true }),
      ...(draft.messageKey && { messageKey: draft.messageKey }),
    };
  }

  return rules;
}

/**
 * Counts the rules a draft sets: those that react, LOG being no reaction.
 *
 * @param drafts - The drafts, by threat id.
 * @returns How many drafts carry WARN, RESTRICT or TERMINATE.
 */
export const raspDraftCount = (drafts: Record<string, RaspPolicyDraft>) =>
  Object.values(drafts).filter((draft) => draft.action !== 'LOG').length;

/** The composed-risk section of a preview, read three ways. */
export type RaspComposedRisk =
  { kind: 'none' } | { kind: 'unreadable' } | { kind: 'section'; section: ApiRaspRiskComposition };

/**
 * Reads the composed-risk section a preview's candidate carries. A candidate
 * without one is `none`, and the page shows nothing; one whose three required
 * members are not what the schema names is `unreadable`, and the page says so
 * rather than drawing a formula it is not.
 *
 * @param document - The preview's candidate.
 * @returns The section, or why there is none to show.
 */
export function raspComposedRisk(document: Record<string, unknown> | undefined): RaspComposedRisk {
  const section = document?.riskComposition;

  if (section === null || section === undefined) {
    return { kind: 'none' };
  }

  const record = asRecord(section);
  const families = record.families;

  const isReadable =
    record === section &&
    typeof record.version === 'number' &&
    typeof record.freshnessMillis === 'number' &&
    asRecord(families) === families;

  return isReadable
    ? { kind: 'section', section: section as ApiRaspRiskComposition }
    : { kind: 'unreadable' };
}

/** The bands of the composed risk, in the order the device escalates through them. */
export const RASP_RISK_BANDS = [
  { band: 'monitor', member: null },
  { band: 'challenge', member: 'challengeAction' },
  { band: 'restrict', member: 'restrictAction' },
  { band: 'block', member: 'blockAction' },
] as const;

/** The action the runtime takes for a band whose member the section leaves out. */
const BAND_DEFAULTS = {
  challengeAction: 'WARN',
  restrictAction: 'RESTRICT',
  blockAction: 'TERMINATE',
} as const;

/**
 * The action a band escalates to: the one the section carries, or the
 * runtime's own default for it. The monitor band never escalates.
 *
 * @param section - The composed-risk section.
 * @param member - The band's action member, null for monitor.
 * @returns The action, or null for the monitor band.
 */
export function raspBandAction(
  section: ApiRaspRiskComposition,
  member: (typeof RASP_RISK_BANDS)[number]['member']
): ApiRaspPolicyAction | null {
  if (member === null) {
    return null;
  }

  return section[member] ?? BAND_DEFAULTS[member];
}

/**
 * The message keys a policy's rules, tool rules and operations name.
 *
 * @param document - The policy's document, or nothing.
 * @returns The keys, sorted and unique.
 */
export function raspReferencedMessageKeys(document: Record<string, unknown> | null | undefined) {
  const keys = new Set<string>();

  for (const member of ['rules', 'toolRules', 'operations']) {
    for (const rule of Object.values(asRecord(document?.[member]))) {
      const key = asRecord(rule).messageKey;

      if (typeof key === 'string' && key) {
        keys.add(key);
      }
    }
  }

  return [...keys].sort();
}

/**
 * Counts, per locale of the table, the referenced keys it has no text for:
 * the cells a device would fill with the safe fallback.
 *
 * @param table - The app's locale table.
 * @param keys - The keys the policy references.
 * @returns The count of missing texts per locale.
 */
export function raspMissingCells(table: ApiRaspLocaleTableRow, keys: string[]) {
  return Object.fromEntries(
    Object.entries(table.locales).map(([locale, texts]) => [
      locale,
      keys.filter((key) => !texts[key]).length,
    ])
  );
}

/** The device's key contract: lowercase letters, digits, dots and underscores. */
export const RASP_MESSAGE_KEY = /^[a-z0-9_.]+$/;

/** The longest key rasp-api stores. */
export const RASP_MESSAGE_KEY_MAX_LENGTH = 128;

/** The runtime's budget for one text, in UTF-8 bytes. */
const MAX_TEXT_BYTES = 1024;

/**
 * Whether a key and text are ones rasp-api would store, checked before they
 * are sent so the member is told at once.
 *
 * @param key - The key.
 * @param text - The text.
 * @returns True when the key follows the device's contract and the text fits its budget.
 */
export const isRaspMessageValid = (key: string, text: string) =>
  key.length <= RASP_MESSAGE_KEY_MAX_LENGTH &&
  RASP_MESSAGE_KEY.test(key) &&
  text.trim().length > 0 &&
  new TextEncoder().encode(text).length <= MAX_TEXT_BYTES;

/** The languages the console shows a column for, as the console it replaces did. */
export const RASP_MESSAGE_LANGUAGES = ['en', 'hi', 'de'] as const;

/** One key of the table, with its text in each language it has one. */
export interface RaspMessageKeyRow {
  key: string;
  texts: ApiRaspMessageEntryRow[];
}

/**
 * Groups an app's texts by key, sorted by key.
 *
 * @param entries - The texts, one per key and language.
 * @returns One row per key.
 */
export function raspMessageKeyRows(entries: ApiRaspMessageEntryRow[]): RaspMessageKeyRow[] {
  const byKey = new Map<string, ApiRaspMessageEntryRow[]>();

  for (const entry of entries) {
    byKey.set(entry.key, [...(byKey.get(entry.key) ?? []), entry]);
  }

  return [...byKey.keys()].sort().map((key) => ({ key, texts: byKey.get(key) ?? [] }));
}

/** The categories the taxonomy groups its threats in, which the console names. */
const NAMED_CATEGORIES = [
  'device',
  'tamper',
  'instr',
  'ai',
  'net',
  'screen',
  'debug',
  'ui',
  'attest',
] as const;

/**
 * Whether the taxonomy's category is one the console has a name for.
 *
 * @param category - The category id.
 * @returns True for the nine the taxonomy ships.
 */
const isNamedCategory = (category: string): category is (typeof NAMED_CATEGORIES)[number] =>
  NAMED_CATEGORIES.some((named) => named === category);

/**
 * Names a threat category in the account's language; an id the console does
 * not know reads as the taxonomy spells it.
 *
 * @param category - The category id.
 * @returns Its name.
 */
export const raspCategoryName = (category: string) =>
  isNamedCategory(category) ? akMT(`rasp.policy.categories.${category}`) : category;

/**
 * Whether a profile is a monitor baseline: a baseline whose every default
 * response is LOG and nothing else, so an app starting on it reacts to nothing.
 *
 * @param profile - The profile.
 * @returns True for a monitor-only baseline.
 */
export const isRaspMonitorBaseline = (profile: ApiRaspProfileRow) =>
  profile.isBaseline &&
  Object.values(profile.defaultResponses).every(
    (response) => response.action === 'LOG' && Object.keys(response).length === 1
  );

/**
 * Reads the rollout field as a share of installs: a whole number from 0 to 100.
 *
 * @param value - What the field holds.
 * @returns The share, or null when the field holds anything else.
 */
export function raspRolloutPercent(value: string): number | null {
  const percent = Number(value);

  return value.trim() !== '' && Number.isInteger(percent) && percent >= 0 && percent <= 100
    ? percent
    : null;
}
