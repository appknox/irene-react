import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspRiskPage } from '@irene/api/services/rasp';

/**
 * What the figures above rest on: the risk formula as rasp-api serves it, once
 * it answers, and what a revocation does and does not reach.
 *
 * @param props.risk - The risk read, undefined until it answers.
 */
export function RaspInstallsNotes({ risk }: Readonly<{ risk?: ApiRaspRiskPage }>) {
  return (
    <AkTypography variant="body2" color="textSecondary" data-test-rasp-installs-notes>
      {risk &&
        `${akMT('rasp.installs.list.formula', {
          severity: risk.formula.weights.severity ?? 0,
          repetition: risk.formula.weights.repetition ?? 0,
          recency: risk.formula.weights.recency ?? 0,
          days: risk.formula.decayHalfLifeDays,
          rule: risk.formula.riskyWhen,
          note: risk.note,
        })} `}
      {akMT('rasp.installs.list.revocationNote')}
    </AkTypography>
  );
}
