import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { scanStatusChip } from '@/relations/sbom';
import type { SbomFile } from '@irene/api/services/sbom';

/**
 * The chip of an app's latest scan, "never initiated" when it has none.
 *
 * irene shows a dash while the file record is still loading; here the caller
 * decides that, since a React record is either held or absent.
 *
 * @param props.file - The app's latest SBOM file, if it has one.
 */
export function SbomScanStatus({ file }: Readonly<{ file?: SbomFile | null }>) {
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
