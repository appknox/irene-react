import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAssetOccurrence } from '@irene/api/services/sbom';

import { codeExtractsOf } from '@/features/sbom/pages/crypto-asset/places';

import { DetailHeading } from './detail-section';
import { FirstFew } from './first-few';

const EXTRACTS_SHOWN_AT_FIRST = 3;

interface CodeContextProps {
  places: ApiCryptoAssetOccurrence[];
  canCount: boolean;
}

/**
 * The calls an asset is used in, as far as the scan could read them.
 *
 * Most places of an asset have the same call, so each different one is shown once.
 *
 * @param props.places - Where the asset was found.
 * @param props.canCount - Whether these are all the places, so that a call can be counted.
 */
export function CodeContext({ places, canCount }: Readonly<CodeContextProps>) {
  const extracts = codeExtractsOf(places);
  const title = akMT('sbomModule.cbom.details.codeContext');

  if (extracts.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      <DetailHeading>{title}</DetailHeading>

      <FirstFew items={extracts} limit={EXTRACTS_SHOWN_AT_FIRST} label={title}>
        {(shown) => (
          <ul className="flex flex-col gap-1.75">
            {shown.map(({ code, count }) => (
              <li
                key={code}
                className="flex flex-col gap-1 bg-neutral-100 px-2.75 py-2.25"
                data-test-crypto-asset-code
              >
                <AkTypography
                  tag="pre"
                  variant="body2"
                  breakWord
                  className="font-mono whitespace-pre-wrap"
                >
                  {code}
                </AkTypography>

                {canCount && extracts.length > 1 && (
                  <AkTypography variant="body2" color="textSecondary">
                    {akMT('sbomModule.cbom.details.usedIn', { count })}
                  </AkTypography>
                )}
              </li>
            ))}
          </ul>
        )}
      </FirstFew>
    </div>
  );
}
