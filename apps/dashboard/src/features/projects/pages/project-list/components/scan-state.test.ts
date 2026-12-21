import { describe, expect, it } from 'vitest';

import {
  manualScanState,
  scanState,
} from '@/features/projects/pages/project-list/components/scan-state';

import { ENUMS } from '@irene/enums';
import { buildProjectLastFile } from '@tests/factories';

describe('scanState', () => {
  it('reads a finished scan as done', () => {
    expect(scanState(true)).toBe('done');
  });

  it.each([
    ['unfinished', false],
    ['not reported', undefined],
  ])('reads a scan that is %s as pending', (_, isDone) => {
    expect(scanState(isDone)).toBe('pending');
  });
});

describe('manualScanState', () => {
  it('reads a finished penetration test as done', () => {
    const file = buildProjectLastFile({ is_manual_done: true, manual: ENUMS.MANUAL.REQUESTED });

    expect(manualScanState(file)).toBe('done');
  });

  it('sets one that was asked for apart from one simply waiting', () => {
    const requested = buildProjectLastFile({
      is_manual_done: false,
      manual: ENUMS.MANUAL.REQUESTED,
    });

    const waiting = buildProjectLastFile({ is_manual_done: false, manual: ENUMS.MANUAL.NONE });

    expect(manualScanState(requested)).toBe('requested');
    expect(manualScanState(waiting)).toBe('pending');
  });

  it('reads a project with no upload as pending', () => {
    expect(manualScanState(undefined)).toBe('pending');
  });
});
