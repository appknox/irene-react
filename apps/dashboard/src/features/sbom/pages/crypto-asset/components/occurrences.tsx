import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAssetDetail, ApiCryptoAssetOccurrence } from '@irene/api/services/sbom';

import { placeLabel } from '@/features/sbom/pages/crypto-asset/places';

import { DetailHeading } from './detail-section';
import { FirstFew } from './first-few';

const PLACES_SHOWN_AT_FIRST = 5;

interface OccurrencesProps {
  asset: Pick<ApiCryptoAssetDetail, 'occurrences' | 'occurrences_count'>;
}

/**
 * Every place an asset was found in, a few of them until the rest are asked for.
 *
 * The server lists only so many, and the count in the title is the real one.
 *
 * @param props.asset - The asset, with where it was found.
 */
export function Occurrences({ asset }: Readonly<OccurrencesProps>) {
  const { occurrences, occurrences_count } = asset;
  const title = akMT('sbomModule.cbom.details.occurrences', { count: occurrences_count });

  return (
    <div className="flex flex-col gap-2">
      <DetailHeading>{title}</DetailHeading>

      <FirstFew items={occurrences} limit={PLACES_SHOWN_AT_FIRST} label={title}>
        {(places) => (
          <ul className="flex flex-col gap-1.75">
            {places.map((place, index) => (
              <Place key={`${index} ${place.location}`} place={place} />
            ))}
          </ul>
        )}
      </FirstFew>
    </div>
  );
}

/**
 * One place: where it is, then the library it is in and how it was found.
 *
 * @param props.place - The place.
 */
function Place({ place }: Readonly<{ place: ApiCryptoAssetOccurrence }>) {
  return (
    <li className="flex flex-col gap-0.5 bg-neutral-100 px-2 py-1.75" data-test-crypto-asset-place>
      <AkTypography tag="span" variant="body2" breakWord className="font-mono">
        {placeLabel(place)}
      </AkTypography>

      <AkTypography tag="span" variant="body2" color="textSecondary" breakWord>
        {[place.component, place.how].filter(Boolean).join(' · ')}
      </AkTypography>
    </li>
  );
}
