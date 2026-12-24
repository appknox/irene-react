import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import { isWebUrl } from './web-url';

describe('isWebUrl', () => {
  it('accepts http and https addresses', () => {
    expect(isWebUrl(faker.internet.url({ protocol: 'http' }))).toBe(true);
    expect(isWebUrl(faker.internet.url({ protocol: 'https' }))).toBe(true);
    expect(isWebUrl('HTTPS://EXAMPLE.COM')).toBe(true);
  });

  it.each([
    'javascript:alert(1)',
    ' JavaScript:alert(1)',
    'data:text/html,x',
    'file:///etc/passwd',
    'ftp://example.com',
    '/relative/path',
    '//example.com',
    'www.example.com',
    'http-docs',
    '-',
    '',
  ])('rejects %j', (value) => {
    expect(isWebUrl(value)).toBe(false);
  });
});
