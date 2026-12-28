import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAssetDetail, ApiCryptoAssetOccurrence } from '@irene/api/services/sbom';

import { sourceLabel } from '@/features/sbom/pages/cbom/labels';

import { DetailSection } from './detail-section';

/* How many places the drawer opens on, so a long list does not bury what is above it. */
const PLACES_SHOWN_AT_FIRST = 5;

interface AssetPlacesProps {
  asset: Pick<ApiCryptoAssetDetail, 'occurrences' | 'occurrences_count'>;
}

/**
 * Every place an asset was found in, a few of them until the rest are asked for.
 *
 * The server lists only so many, so the count in the title is the real one, and a line under
 * the list says where some are missing.
 *
 * @param props.asset - The asset, with where it was found.
 */
export function AssetPlaces({ asset }: Readonly<AssetPlacesProps>) {
  const { occurrences, occurrences_count } = asset;
  const [isExpanded, setIsExpanded] = useState(false);
  const shown = isExpanded ? occurrences : occurrences.slice(0, PLACES_SHOWN_AT_FIRST);
  const isMissingSome = occurrences_count > occurrences.length;

  if (occurrences.length === 0) {
    return null;
  }

  return (
    <DetailSection title={akMT('sbomModule.cbom.details.foundIn', { count: occurrences_count })}>
      <ul className="px-3.5">
        {shown.map((place, index) => (
          <Place key={`${index} ${place.location}`} place={place} />
        ))}
      </ul>

      <div className="flex flex-col items-start gap-2 px-3.5 pb-3.5 empty:hidden">
        {occurrences.length > PLACES_SHOWN_AT_FIRST && (
          <AkButton
            variant="text"
            size="sm"
            className="px-0"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded(!isExpanded)}
            data-test-cbom-toggle-places
          >
            {isExpanded ? akMT('showLess') : akMT('showMore')}
          </AkButton>
        )}

        {isMissingSome && shown.length === occurrences.length && (
          <AkTypography variant="body2" color="textSecondary">
            {akMT('sbomModule.cbom.details.shownOfTotal', {
              shown: occurrences.length,
              total: occurrences_count,
            })}
          </AkTypography>
        )}
      </div>
    </DetailSection>
  );
}

/**
 * One place, by its location, then what is known about it.
 *
 * @param props.place - The place.
 */
function Place({ place }: Readonly<{ place: ApiCryptoAssetOccurrence }>) {
  const facts = [
    { label: akMT('sbomModule.cbom.details.component'), value: place.component },
    { label: akMT('sbomModule.cbom.details.source'), value: sourceLabel(place.source) },
    { label: akMT('sbomModule.cbom.details.how'), value: place.how },
  ].filter(({ value }) => value !== '');

  return (
    <li
      className="flex flex-col gap-1.5 border-b border-divider py-3.5 last:border-b-0"
      data-test-cbom-place
    >
      <AkTypography fontWeight="medium" className="font-mono break-all">
        {place.location}
      </AkTypography>

      <div className="flex flex-col gap-1">
        {facts.map(({ label, value }) => (
          <div key={label} className="flex flex-wrap gap-x-1.5">
            <AkTypography tag="span" variant="body2" color="textSecondary">
              {label}
            </AkTypography>

            <AkTypography tag="span" variant="body2" breakWord className="min-w-0">
              {value}
            </AkTypography>
          </div>
        ))}
      </div>
    </li>
  );
}
