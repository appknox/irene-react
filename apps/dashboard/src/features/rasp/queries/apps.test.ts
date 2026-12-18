import { describe, expect, it } from 'vitest';

import { buildRaspBuildRow } from '@tests/factories';
import type { ApiRaspBuildRow } from '@irene/api/services/rasp';

import {
  isRaspBuildSettled,
  RASP_BUILD_POLL_LIMIT,
  RASP_BUILD_POLL_MS,
  raspBuildOptions,
  raspBuildPollInterval,
} from './apps';

/** Asks how long to wait before reading again, given what was last read and how many times. */
const nextPoll = (data: ApiRaspBuildRow | undefined, dataUpdateCount: number) =>
  raspBuildPollInterval({ state: { data, dataUpdateCount } });

describe('isRaspBuildSettled', () => {
  it.each(['ok', 'warn', 'failed'])('reads a %s build as settled', (status) => {
    expect(isRaspBuildSettled({ status })).toBe(true);
  });

  it.each(['queued', 'running'])('reads a %s build as still in the wrapper', (status) => {
    expect(isRaspBuildSettled({ status })).toBe(false);
  });
});

describe('raspBuildPollInterval', () => {
  it('reads a build again every second while the wrapper works on it', () => {
    expect(nextPoll(buildRaspBuildRow({ status: 'running' }), 3)).toBe(RASP_BUILD_POLL_MS);
  });

  it('reads again while nothing has been read yet', () => {
    expect(nextPoll(undefined, 0)).toBe(RASP_BUILD_POLL_MS);
  });

  it('stops once the build settles', () => {
    expect(nextPoll(buildRaspBuildRow({ status: 'ok' }), 3)).toBe(false);
  });

  it('stops waiting after the last read it allows', () => {
    expect(nextPoll(buildRaspBuildRow({ status: 'queued' }), RASP_BUILD_POLL_LIMIT)).toBe(false);
  });
});

describe('raspBuildOptions', () => {
  it('waits on the organization and the build', () => {
    expect(raspBuildOptions('', 'build-1').enabled).toBe(false);
    expect(raspBuildOptions('1', '').enabled).toBe(false);
    expect(raspBuildOptions('1', 'build-1').enabled).toBe(true);
  });

  it('reads the build again on its own interval', () => {
    expect(raspBuildOptions('1', 'build-1').refetchInterval).toBe(raspBuildPollInterval);
  });
});
