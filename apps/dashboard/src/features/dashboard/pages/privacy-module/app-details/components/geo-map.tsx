import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

import { worldMapOptions, type WorldFeature } from '@/queries/world';

import { buildCountryPaths, MAP_VIEWBOX } from '../world-paths';
import type { GeoCountry } from '../geo';

interface GeoMapProps {
  countries: GeoCountry[];
  onSelect: (country: GeoCountry) => void;
}

/**
 * Where in the world the app sends data.
 *
 * Drawn from the map that ships with the app rather than a charting library:
 * the shapes are the only thing needed, and a library for them would be the
 * largest thing on the page.
 *
 * @param props.countries - The countries the app reaches.
 * @param props.onSelect - Opens one country's hosts.
 */
export function GeoMap({ countries, onSelect }: Readonly<GeoMapProps>) {
  const { data: world } = useQuery(worldMapOptions());
  const [hovered, setHovered] = useState<GeoCountry | null>(null);

  const reached = useMemo(
    () => new Map(countries.map((country) => [country.code, country])),
    [countries]
  );

  const paths = useMemo(
    () => buildCountryPaths((world?.features ?? []) as WorldFeature[]),
    [world]
  );

  return (
    <div className="relative" data-test-privacy-geo-map>
      <svg
        viewBox={MAP_VIEWBOX}
        className="h-auto w-full"
        role="img"
        aria-label={String(akMT('privacyModule.mapView'))}
      >
        {paths.map(({ code, d }) => {
          const country = reached.get(code);

          return (
            <path
              key={code}
              d={d}
              className={
                country
                  ? country.isHighRisk
                    ? 'cursor-pointer fill-danger-subtle stroke-border hover:fill-danger'
                    : 'cursor-pointer fill-info-surface stroke-border hover:fill-info'
                  : 'fill-neutral-100 stroke-border'
              }
              strokeWidth={0.2}
              onMouseEnter={() => country && setHovered(country)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => country && onSelect(country)}
              data-test-privacy-geo-map-country={code}
            />
          );
        })}
      </svg>

      {hovered && (
        <div
          className="
            absolute top-2 right-2 flex flex-col gap-2 rounded-sm bg-background p-3 shadow-2
          "
          data-test-privacy-geo-map-tooltip
        >
          <div className="flex items-center gap-2">
            <AkTypography fontWeight="medium">{hovered.name}</AkTypography>

            <span className="flex items-center gap-1">
              <AkIcon name="material-symbols:language" className="size-3.5" />

              <AkTypography variant="body2">{hovered.hosts.length}</AkTypography>
            </span>
          </div>

          <AkButton
            variant="text"
            size="xs"
            onClick={() => onSelect(hovered)}
            data-test-privacy-geo-map-know-more
          >
            {akMT('knowMore')}
          </AkButton>
        </div>
      )}
    </div>
  );
}
