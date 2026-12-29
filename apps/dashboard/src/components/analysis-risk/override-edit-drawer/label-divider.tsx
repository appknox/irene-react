import { AkTypography } from '@irene/ui/ak-typography';

interface LabelDividerProps {
  label: string;
}

/**
 * A dashed rule with a word resting on it, which joins a severity to the rule
 * it is applied under.
 *
 * @param props.label - The word on the rule.
 */
export function LabelDivider({ label }: Readonly<LabelDividerProps>) {
  return (
    <div className="relative flex h-6 w-25 items-center justify-center" aria-hidden="true">
      <span className="absolute inset-x-0 border-b border-dashed border-border" />

      <AkTypography
        tag="div"
        className="
          relative inline-flex h-6 min-w-8 items-center rounded-md bg-neutral-100 px-2.5 text-sm
        "
      >
        {label}
      </AkTypography>
    </div>
  );
}
