import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import { RASP_SIZE_BUDGET, raspAddedBytes, raspMegabytes } from '@/features/rasp/utils/builds';

import { BudgetMeter } from './budget-meter';

/** Props for `BuildOverhead`. */
interface BuildOverheadProps {
  build: { sourceBytes?: number | null; outputBytes?: number | null };
}

/**
 * What protection costs a wrapped app. Its added size is measured from the two
 * files; nothing measures how much slower the app starts, which is said rather
 * than shown as zero.
 *
 * @param props.build - The sizes of the uploaded and the protected file.
 */
export function BuildOverhead({ build }: Readonly<BuildOverheadProps>) {
  const added = raspAddedBytes(build);

  return (
    <div className="flex flex-col gap-4">
      {added === null ? (
        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.apps.budget.sizeUnknown')}
        </AkTypography>
      ) : (
        <BudgetMeter
          label={akMT('rasp.apps.budget.addedSize')}
          value={added}
          budget={RASP_SIZE_BUDGET}
          text={akMT('rasp.apps.budget.megabytes', {
            value: raspMegabytes(added),
            budget: RASP_SIZE_BUDGET / 1_048_576,
          })}
        />
      )}

      <AkTypography variant="body2" color="textSecondary">
        {akMT('rasp.apps.budget.coldStartUnknown')}
      </AkTypography>
    </div>
  );
}
