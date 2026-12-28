import { akMT } from '@irene/translations/intl';
import { hasScanLimits } from '@/features/sbom/pages/cbom/scan-limits';
import type { ApiCryptoAssetSummary } from '@irene/api/services/sbom';

import { CbomNotice } from './notice';

/**
 * Says why a file has no assets to list.
 *
 * A scan that failed, or never ran, is never worded as a file with nothing in it. Nor is one
 * that finished but could not check everything.
 *
 * @param props.summary - What the scan came to.
 */
export function NoAssetsNotice({ summary }: Readonly<{ summary: ApiCryptoAssetSummary }>) {
  if (summary.scan_status === 'failed') {
    return (
      <CbomNotice
        isFailure
        title={akMT('sbomModule.cbom.failed.title')}
        description={akMT('sbomModule.cbom.failed.description')}
      />
    );
  }

  if (summary.scan_status === 'not_scanned') {
    return (
      <CbomNotice
        title={akMT('sbomModule.cbom.notScanned.title')}
        description={akMT('sbomModule.cbom.notScanned.description')}
      />
    );
  }

  return (
    <CbomNotice
      title={akMT('sbomModule.cbom.empty.title')}
      description={
        hasScanLimits(summary)
          ? akMT('sbomModule.cbom.empty.partialDescription')
          : akMT('sbomModule.cbom.empty.description')
      }
    />
  );
}
