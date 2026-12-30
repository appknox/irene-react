import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkTypography } from '@irene/ui/ak-typography';
import { scanStatusChip } from '@/relations/sbom';
import type { SbomFile } from '@irene/api/services/sbom';

/**
 * The chip of an app's latest scan, "never initiated" when it has none.
 *
 * @param props.file - The app's latest SBOM file, if it has one.
 * @param props.isUnread - Whether there is a scan whose record has not been read, which draws a dash.
 */
export function SbomScanStatus({
  file,
  isUnread = false,
}: Readonly<{ file?: SbomFile | null; isUnread?: boolean }>) {
  if (isUnread) {
    return <AkTypography tag="span">-</AkTypography>;
  }

  const chip = scanStatusChip(file ?? undefined);

  return (
    <AkChip
      variant="semi-filled"
      size="small"
      color={chip.color}
      label={akMT(chip.labelKey)}
      data-test-sbom-scan-status
    />
  );
}
