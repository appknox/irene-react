import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { proxyValidationError } from '@/features/projects/pages/project-settings/utils/proxy';

describe('proxyValidationError', () => {
  it('accepts a host and a port in range', () => {
    expect(proxyValidationError('proxy.test', '8080')).toBeUndefined();
  });

  it('accepts the lowest and highest ports', () => {
    expect(proxyValidationError('proxy.test', '1')).toBeUndefined();
    expect(proxyValidationError('proxy.test', '65535')).toBeUndefined();
  });

  it('asks for a host when only a port is given', () => {
    expect(proxyValidationError('  ', '8080')).toBe("Host can't be empty");
  });

  it('asks for a port when only a host is given', () => {
    expect(proxyValidationError('proxy.test', '  ')).toBe("Port can't be empty");
  });

  it('refuses a port below the range', () => {
    expect(proxyValidationError('proxy.test', '0')).toBe(akMT('proxyPortRange'));
  });

  it('refuses a port above the range', () => {
    expect(proxyValidationError('proxy.test', '65536')).toBe(akMT('proxyPortRange'));
  });

  it('refuses a port that is not a whole number', () => {
    expect(proxyValidationError('proxy.test', '80.5')).toBe(akMT('proxyPortRange'));
    expect(proxyValidationError('proxy.test', 'http')).toBe(akMT('proxyPortRange'));
  });
});
