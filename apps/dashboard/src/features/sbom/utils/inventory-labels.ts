import { akMT } from '@irene/translations/intl';
import { inventoryTypeLabel } from '@/relations/sbom';
import type { SbomInventoryComponent } from '@irene/api/services/sbom';

/** The type of an inventory component as the list and its drawer read it. */
export function inventoryTypeText(component: SbomInventoryComponent) {
  const label = inventoryTypeLabel(component);

  return 'text' in label ? label.text : akMT(label.key);
}
