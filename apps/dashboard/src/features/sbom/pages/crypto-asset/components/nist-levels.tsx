import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

/** What each level is measured against, from 0 up. */
const LEVEL_MEANINGS = [
  'sbomModule.cbom.quantum.nist.level0',
  'sbomModule.cbom.quantum.nist.level1',
  'sbomModule.cbom.quantum.nist.level2',
  'sbomModule.cbom.quantum.nist.level3',
  'sbomModule.cbom.quantum.nist.level4',
  'sbomModule.cbom.quantum.nist.level5',
] as const;

/**
 * The level of this asset and what it stands for. Left out where the asset has none.
 *
 * @param props.level - The level of the asset, or null where it has none.
 */
export function NistLevelOfAsset({ level }: Readonly<{ level: number | null }>) {
  const meaning = level === null ? undefined : LEVEL_MEANINGS[level];

  if (meaning === undefined) {
    return null;
  }

  return (
    <AkTypography breakWord>
      <strong>{akMT('sbomModule.cbom.quantum.nist.ofAsset', { level })}</strong> {akMT(meaning)}
    </AkTypography>
  );
}

/**
 * What the levels of NIST stand for, with the one of this asset marked.
 *
 * The bold of that row is set on its cells, because the styles of the Ember app give every
 * cell a weight of its own.
 *
 * @param props.level - The level of the asset, or null where it has none.
 */
export function NistLevels({ level }: Readonly<{ level: number | null }>) {
  return (
    <details open className="group/levels" data-test-crypto-asset-nist-levels>
      <summary
        className="
          inline-flex cursor-pointer list-none items-center gap-1 text-foreground-muted
          [&::-webkit-details-marker]:hidden
        "
      >
        <AkIcon
          name="material-symbols:expand-more"
          className="size-4 -rotate-90 group-open/levels:rotate-0"
        />

        <AkTypography tag="span" variant="body2">
          {akMT('sbomModule.cbom.quantum.nist.title')}
        </AkTypography>
      </summary>

      <div className="flex flex-col gap-2 pt-1.5">
        <AkTypography variant="body2">
          {akMT('sbomModule.cbom.quantum.nist.description')}
        </AkTypography>

        <table className="w-full text-left text-md">
          <thead>
            <tr className="border-b border-border bg-neutral-100 text-foreground-muted">
              <th scope="col" className="w-24 px-2.75 py-2 font-semibold">
                {akMT('sbomModule.cbom.quantum.nist.level')}
              </th>

              <th scope="col" className="px-2.75 py-2 font-semibold">
                {akMT('sbomModule.cbom.quantum.nist.meaning')}
              </th>
            </tr>
          </thead>

          <tbody>
            {LEVEL_MEANINGS.map((meaning, value) => (
              <tr
                key={meaning}
                aria-current={value === level || undefined}
                className="group/level border-b border-border aria-[current=true]:bg-neutral-100"
              >
                <td
                  className="
                    px-2.75 py-2 align-top font-mono
                    group-aria-[current=true]/level:font-semibold
                  "
                >
                  {value}
                </td>

                <td className="px-2.75 py-2 group-aria-[current=true]/level:font-semibold">
                  {akMT(meaning)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
