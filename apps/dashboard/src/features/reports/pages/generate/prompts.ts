import type { PlainMessageId } from '@irene/translations/messages';

/**
 * The example categories, in the order the picker lists them: the same set and
 * order as irene's AI reporting page.
 */
export const PROMPT_CATEGORIES = ['scan', 'sbom', 'privacyShield', 'storeknox', 'storeReleaseReadiness', 'users'] as const;

/** One example category. */
export type PromptCategory = (typeof PROMPT_CATEGORIES)[number];

/** The five example prompts of each category, as message ids so both languages carry them. */
export const EXAMPLE_PROMPTS: Record<PromptCategory, PlainMessageId[]> = {
  scan: [
    'reportModule.examples.scan.prompt1',
    'reportModule.examples.scan.prompt2',
    'reportModule.examples.scan.prompt3',
    'reportModule.examples.scan.prompt4',
    'reportModule.examples.scan.prompt5',
  ],
  sbom: [
    'reportModule.examples.sbom.prompt1',
    'reportModule.examples.sbom.prompt2',
    'reportModule.examples.sbom.prompt3',
    'reportModule.examples.sbom.prompt4',
    'reportModule.examples.sbom.prompt5',
  ],
  privacyShield: [
    'reportModule.examples.privacyShield.prompt1',
    'reportModule.examples.privacyShield.prompt2',
    'reportModule.examples.privacyShield.prompt3',
    'reportModule.examples.privacyShield.prompt4',
    'reportModule.examples.privacyShield.prompt5',
  ],
  storeknox: [
    'reportModule.examples.storeknox.prompt1',
    'reportModule.examples.storeknox.prompt2',
    'reportModule.examples.storeknox.prompt3',
    'reportModule.examples.storeknox.prompt4',
    'reportModule.examples.storeknox.prompt5',
  ],
  storeReleaseReadiness: [
    'reportModule.examples.storeReleaseReadiness.prompt1',
    'reportModule.examples.storeReleaseReadiness.prompt2',
    'reportModule.examples.storeReleaseReadiness.prompt3',
    'reportModule.examples.storeReleaseReadiness.prompt4',
    'reportModule.examples.storeReleaseReadiness.prompt5',
  ],
  users: [
    'reportModule.examples.users.prompt1',
    'reportModule.examples.users.prompt2',
    'reportModule.examples.users.prompt3',
    'reportModule.examples.users.prompt4',
    'reportModule.examples.users.prompt5',
  ],
};

/** The longest question Luna takes, as irene limits it. */
export const PROMPT_MAX_LENGTH = 400;
