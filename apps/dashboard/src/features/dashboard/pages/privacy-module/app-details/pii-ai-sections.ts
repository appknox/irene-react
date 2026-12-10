import { akMT } from '@irene/translations/intl';
import type { PoweredByAiSection } from '@/components/powered-by-ai';

/** What the AI behind the personal-data findings does with an account's data. */
export const PII_AI_SECTIONS: PoweredByAiSection[] = [
  {
    title: akMT('privacyModule.piiAiDrawer.aiDataQ1'),
    body: akMT('privacyModule.piiAiDrawer.aiDataQ1Desc'),
  },
  {
    title: akMT('privacyModule.piiAiDrawer.aiDataQ2'),
    body: akMT('privacyModule.piiAiDrawer.aiDataQ2Desc'),
  },
  {
    title: akMT('privacyModule.piiAiDrawer.aiDataQ3'),
    body: akMT('privacyModule.piiAiDrawer.aiDataQ3Desc'),
  },
];
