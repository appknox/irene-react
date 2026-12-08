/** A colour as hue (0 to 360), saturation and brightness (0 to 1), as the picker moves through it. */
export interface Hsv {
  h: number;
  s: number;
  v: number;
}

/**
 * A typed colour as #RRGGBB, or null when it is not one: "#2f6fde",
 * "2F6FDE" and "#26d" all count.
 *
 * @param text - What was typed.
 * @returns The colour, upper case with its #, or null.
 */
export function parseHex(text: string): string | null {
  const digits = text.trim().replace(/^#/, '');

  if (/^[0-9a-f]{3}$/i.test(digits)) {
    return `#${[...digits].map((digit) => digit + digit).join('')}`.toUpperCase();
  }

  return /^[0-9a-f]{6}$/i.test(digits) ? `#${digits}`.toUpperCase() : null;
}

/**
 * A #RRGGBB colour as hue, saturation and brightness.
 *
 * @param hex - The colour; anything else reads as black.
 * @returns The colour in HSV.
 */
export function hexToHsv(hex: string): Hsv {
  const value = parseHex(hex) ?? '#000000';

  const [r, g, b] = [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16) / 255) as [
    number,
    number,
    number,
  ];

  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let h = 0;

  if (delta) {
    if (max === r) {
      h = ((g - b) / delta) % 6;
    } else if (max === g) {
      h = (b - r) / delta + 2;
    } else {
      h = (r - g) / delta + 4;
    }
  }

  return { h: (h * 60 + 360) % 360, s: max ? delta / max : 0, v: max };
}

/**
 * Hue, saturation and brightness as #RRGGBB.
 *
 * @param hsv - The colour in HSV.
 * @returns The colour, upper case.
 */
export function hsvToHex({ h, s, v }: Hsv): string {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;

    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
  };

  return `#${[5, 3, 1].map((n) => channel(n).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}
