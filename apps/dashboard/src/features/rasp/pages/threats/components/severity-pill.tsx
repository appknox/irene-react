import { akMT } from '@irene/translations/intl';
import { cn } from '@irene/ui/cn';
import { SEVERITY_FILL } from '@/features/rasp/pages/threats/utils';
import type { RaspThreatSeverity } from '@irene/api/services/rasp';

/** A severity in white on its own colour. */
export function SeverityPill({ severity }: Readonly<{ severity: RaspThreatSeverity }>) {
  return (
    <span
      className={cn(
        `
          inline-flex h-5.5 min-w-15 items-center justify-center rounded-full px-2 text-sm
          font-medium text-white
        `,
        SEVERITY_FILL[severity]
      )}
      data-test-rasp-severity-pill={severity}
    >
      {akMT(`rasp.common.severity.${severity}`)}
    </span>
  );
}
