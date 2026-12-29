import { getTimeZones } from '@vvo/tzdb';

/** How long a label may run before the select's trigger shows a shortened one. */
const MAX_LABEL_CHARS = 38;

/** How much of the region a shortened label keeps. */
const MAX_REGION_CHARS = 14;

/** How much of the city a shortened label keeps. */
const MAX_CITY_CHARS = 6;

/** One timezone to choose from: its full name, the name the trigger shows, and its IANA id. */
export interface TimezoneOption {
  label: string;
  truncatedLabel: string;
  value: string;
}

/**
 * Cuts a name down to what a shortened label has room for.
 *
 * @param text - The name to cut.
 * @param max - How many characters to keep.
 * @returns The name, followed by an ellipsis where anything was cut.
 */
function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max)}...` : text;
}

/**
 * Writes an offset from UTC the way a timezone list names it.
 *
 * @param minutes - The offset in minutes, negative west of UTC.
 * @returns The offset, as `+5:30` or `-3:00`.
 */
function formatOffset(minutes: number) {
  const sign = minutes >= 0 ? '+' : '-';
  const absolute = Math.abs(minutes);

  return `${sign}${Math.floor(absolute / 60)}:${String(absolute % 60).padStart(2, '0')}`;
}

let cachedOptions: TimezoneOption[] | null = null;

/**
 * Every timezone the window can be read in, named by region and city.
 *
 * Worked out once and held: the list runs to several hundred entries and does
 * not change while the page is open.
 *
 * @returns The timezones, in the order the database lists them.
 */
export function timezoneOptions(): TimezoneOption[] {
  if (cachedOptions !== null) {
    return cachedOptions;
  }

  cachedOptions = getTimeZones().map((zone) => {
    const offset = `(GMT${formatOffset(zone.currentTimeOffsetInMinutes)})`;
    const city = zone.mainCities[0];
    const region = zone.alternativeName;
    const regionAndCity = city ? `${region} – ${city}` : region;
    const label = `${regionAndCity} ${offset}`;

    if (label.length <= MAX_LABEL_CHARS) {
      return { label, truncatedLabel: label, value: zone.name };
    }

    const shortRegion = truncate(region, MAX_REGION_CHARS);
    const shortLabel = city ? `${shortRegion} - ${truncate(city, MAX_CITY_CHARS)}` : shortRegion;

    return { label, truncatedLabel: `${shortLabel} ${offset}`, value: zone.name };
  });

  return cachedOptions;
}

/**
 * Narrows the timezone list to what someone typed.
 *
 * @param term - What was typed.
 * @returns The timezones whose name or IANA id holds it.
 */
export function searchTimezones(term: string) {
  const options = timezoneOptions();

  if (term === '') {
    return options;
  }

  const lowerTerm = term.toLowerCase();

  return options.filter(
    (option) =>
      option.label.toLowerCase().includes(lowerTerm) ||
      option.value.toLowerCase().includes(lowerTerm)
  );
}
