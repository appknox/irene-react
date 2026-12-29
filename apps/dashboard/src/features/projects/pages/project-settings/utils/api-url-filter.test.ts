import { describe, expect, it } from 'vitest';
import { isCapturableHost } from '@/features/projects/pages/project-settings/utils/api-url-filter';

describe('isCapturableHost', () => {
  it('accepts a bare host', () => {
    expect(isCapturableHost('api.appknox.com')).toBe(true);
    expect(isCapturableHost('localhost')).toBe(true);
    expect(isCapturableHost('sub-domain.example.co.uk')).toBe(true);
  });

  it('refuses a host carrying a scheme, a port or a path', () => {
    expect(isCapturableHost('https://api.appknox.com')).toBe(false);
    expect(isCapturableHost('api.appknox.com:443')).toBe(false);
    expect(isCapturableHost('api.appknox.com/users')).toBe(false);
  });

  it('refuses anything that is not a host at all', () => {
    expect(isCapturableHost('')).toBe(false);
    expect(isCapturableHost('not a host')).toBe(false);
    expect(isCapturableHost('-leading.test')).toBe(false);
  });
});
