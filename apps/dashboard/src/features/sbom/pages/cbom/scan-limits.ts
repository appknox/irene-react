import type { ApiCryptoAssetSummary } from '@irene/api/services/sbom';

/** Whether the scan left anything in the file unchecked. */
export const hasScanLimits = ({
  notes,
  unresolved_count,
}: Pick<ApiCryptoAssetSummary, 'notes' | 'unresolved_count'>) =>
  notes.length > 0 || unresolved_count > 0;
