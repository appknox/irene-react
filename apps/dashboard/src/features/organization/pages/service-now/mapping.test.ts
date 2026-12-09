import { describe, expect, it } from 'vitest';
import { isSafeKey } from './mapping';

/*
  Both sides of the field mapping become keys of the payload, and both come from
  names the customer's own instance supplies, so each is held to an identifier's
  shape rather than trusted.
*/
describe('which names may be written into the payload', () => {
  it.each(['short_description', 'u_custom_field', '_leading', 'A1', 'risk'])(
    'accepts %s',
    (key) => {
      expect(isSafeKey(key)).toBe(true);
    }
  );

  /* `\w` covers digits, but an identifier may not start with one. */
  it.each(['1column', '0'])('refuses %s, which starts with a digit', (key) => {
    expect(isSafeKey(key)).toBe(false);
  });

  it.each(['u-column', 'a.b', 'a b', 'a/b', 'a[0]', '', 'é'])('refuses %s', (key) => {
    expect(isSafeKey(key)).toBe(false);
  });

  /* These reach the prototype rather than the object, whatever shape they are. */
  it.each(['__proto__', 'constructor', 'prototype'])('refuses %s outright', (key) => {
    expect(isSafeKey(key)).toBe(false);
  });
});
