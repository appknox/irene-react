import { describe, expect, it } from 'vitest';
import { hexToHsv, hsvToHex, parseHex } from './color';

describe('parseHex', () => {
  it('reads six or three digits, with or without #, and refuses anything else', () => {
    expect(parseHex('#2f6fde')).toBe('#2F6FDE');
    expect(parseHex('2F6FDE')).toBe('#2F6FDE');
    expect(parseHex('#26d')).toBe('#2266DD');
    expect(parseHex('#2f6fd')).toBeNull();
    expect(parseHex('blue')).toBeNull();
  });
});

describe('hexToHsv and hsvToHex', () => {
  it('turn a colour into hue, saturation and brightness and back', () => {
    expect(hexToHsv('#FF0000')).toEqual({ h: 0, s: 1, v: 1 });
    expect(hsvToHex({ h: 120, s: 1, v: 1 })).toBe('#00FF00');

    for (const hex of ['#2F6FDE', '#FE4D3F', '#171717', '#FFFFFF']) {
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
    }
  });

  it('reads a colour that is not hex as black', () => {
    expect(hexToHsv('var(--color-info)')).toEqual({ h: 0, s: 0, v: 0 });
  });

  it('reads the hue of a green-led colour from the green channel', () => {
    expect(hexToHsv('#00FF00')).toEqual({ h: 120, s: 1, v: 1 });
    expect(hexToHsv('#33CC66').h).toBeCloseTo(140);
  });
});
