import { AkTypography } from '@irene/ui/ak-typography';

/**
 * A sub-heading of a run or a case: its sources, artefacts, timeline or evidence.
 *
 * @param props.children - The heading.
 */
export function EvalHeading({ children }: Readonly<{ children: string }>) {
  return (
    <AkTypography tag="h3" variant="subtitle2">
      {children}
    </AkTypography>
  );
}
