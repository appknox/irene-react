import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import { worldMapOptions, type WorldFeature } from '@/queries/world';

import { PrivacyLoader } from '../../components/privacy-loader';
import { buildCountryPaths, MAP_VIEWBOX, type GeoCountry } from '../utils/geo-countries';

/** How long the panel stays mounted after mouseleave, so it can be clicked. */
const DISMISS_DELAY_MS = 150;

interface GeoMapProps {
  countries: GeoCountry[];
  onSelect: (country: GeoCountry) => void;
}

/** The hovered country and the pointer position within the SVG. */
interface HoveredCountry {
  country: GeoCountry;
  x: number;
  y: number;
}

/**
 * An SVG world map of the countries the app's servers are in.
 *
 * Rendered from the bundled GeoJSON rather than a charting library, since only
 * the shapes are needed and the library would dominate the bundle.
 *
 * A country with findings is filled red for a high-risk region and blue
 * otherwise; every other path is inert and raises no panel.
 *
 * @param props.countries - The countries the app's servers are in.
 * @param props.onSelect - Opens one country's hosts.
 */
export function GeoMap({ countries, onSelect }: Readonly<GeoMapProps>) {
  const { data: world, isPending: isWorldPending } = useQuery(worldMapOptions());
  const [hovered, setHovered] = useState<HoveredCountry | null>(null);
  const dismissTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const reached = useMemo(
    () => new Map(countries.map((country) => [country.code, country])),
    [countries]
  );

  const paths = useMemo(
    () => buildCountryPaths((world?.features ?? []) as WorldFeature[]),
    [world]
  );

  useEffect(() => () => clearTimeout(dismissTimer.current), []);

  const follow = (country: GeoCountry | undefined, event: MouseEvent<SVGPathElement>) => {
    clearTimeout(dismissTimer.current);

    // If no country is hovered, clear the hovered state.
    if (!country) {
      setHovered(null);

      return;
    }

    // Get the bounding client rect of the SVG element.
    const box = event.currentTarget.ownerSVGElement?.getBoundingClientRect();

    setHovered({
      country,
      x: event.clientX - (box?.left ?? 0),
      y: event.clientY - (box?.top ?? 0),
    });
  };

  /* Reaching the panel means leaving the path, so the unmount is deferred. */
  const dismiss = () => {
    dismissTimer.current = setTimeout(() => setHovered(null), DISMISS_DELAY_MS);
  };

  if (isWorldPending) {
    return <PrivacyLoader />;
  }

  return (
    <div className="relative" data-test-privacy-geo-map>
      <svg
        viewBox={MAP_VIEWBOX}
        className="h-auto w-full"
        role="img"
        aria-label={akMT('privacyModule.mapView')}
      >
        {paths.map(({ code, d }) => {
          const country = reached.get(code);

          return (
            <path
              key={code}
              d={d}
              className={cn(
                'stroke-neutral-800',
                !country && 'fill-neutral-100',
                country?.isHighRisk && 'cursor-pointer fill-danger',
                country && !country.isHighRisk && 'cursor-pointer fill-map-area'
              )}
              strokeWidth={0.2}
              vectorEffect="non-scaling-stroke"
              onMouseEnter={(event) => follow(country, event)}
              onMouseMove={(event) => follow(country, event)}
              onMouseLeave={dismiss}
              onClick={() => country && onSelect(country)}
              data-test-privacy-geo-map-country={code}
            />
          );
        })}
      </svg>

      {hovered && (
        <div
          className="absolute z-10 w-43 overflow-hidden rounded-sm bg-background shadow-19"
          style={{ left: hovered.x, top: hovered.y }}
          onMouseEnter={() => clearTimeout(dismissTimer.current)}
          onMouseLeave={dismiss}
          data-test-privacy-geo-map-tooltip
        >
          <div className="flex flex-col p-2">
            <AkTypography>{hovered.country.name}</AkTypography>

            <span className="flex items-center gap-1.25">
              <AkIcon name="material-symbols:language" className="size-3.25" />

              <AkTypography variant="body2" fontWeight="bold">
                {hovered.country.hosts.length}
              </AkTypography>
            </span>
          </div>

          <button
            type="button"
            className="w-full bg-neutral-100 p-2 text-left"
            onClick={() => onSelect(hovered.country)}
            data-test-privacy-geo-map-know-more
          >
            <AkTypography fontWeight="medium" underline="always">
              {akMT('knowMore')}
            </AkTypography>
          </button>
        </div>
      )}
    </div>
  );
}
