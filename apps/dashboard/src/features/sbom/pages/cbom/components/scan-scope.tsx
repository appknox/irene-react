import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';

/**
 * Says what the list covers, and what no scan of a file can check.
 *
 * It is there for every scan that finished, as that is when a list could be taken for
 * everything the app does.
 */
export function ScanScope() {
  return (
    <AkTypography color="textSecondary" data-test-cbom-scope>
      {akMT('sbomModule.cbom.scope')}
    </AkTypography>
  );
}
