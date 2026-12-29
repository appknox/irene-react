import { describe, expect, it } from 'vitest';

import {
  asThreshold,
  DEFAULT_THRESHOLD,
} from '@/features/projects/pages/project-settings/integrations/utils/threshold';

import { ENUMS } from '@irene/enums';

describe('reading an integration severity', () => {
  it('keeps a severity the integration offers', () => {
    expect(asThreshold(ENUMS.THRESHOLD.CRITICAL)).toBe(ENUMS.THRESHOLD.CRITICAL);
  });

  it('falls back to the lowest where the server named none', () => {
    expect(asThreshold(null)).toBe(DEFAULT_THRESHOLD);
    expect(asThreshold(undefined)).toBe(DEFAULT_THRESHOLD);
  });

  it('falls back to the lowest where the server named one that is not offered', () => {
    expect(asThreshold(99)).toBe(DEFAULT_THRESHOLD);
  });
});
