import { akMT } from '@irene/translations/intl';
import { aiPurposeDisplay, aiTypeLabelKey } from '@/relations/sbom';
import type { SbomComponent } from '@irene/api/services/sbom';

/** The AI type of a component, or a dash for a class the app does not know. */
export function aiTypeText(component: SbomComponent) {
  const key = aiTypeLabelKey(component);

  return key ? akMT(key) : '-';
}

/** What the component is for; empty when neither the server nor its class says. */
export function aiPurposeText(component: SbomComponent) {
  const purpose = aiPurposeDisplay(component);

  if (purpose === null) {
    return '';
  }

  return 'text' in purpose ? purpose.text : akMT(purpose.key);
}
