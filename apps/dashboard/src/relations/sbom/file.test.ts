import { describe, expect, it } from 'vitest';

import {
  SBOM_REACHABILITY_SCAN_STATUS,
  SBOM_SCAN_STATUS,
  type SbomFile,
} from '@irene/api/services/sbom';

import { buildSbomFile } from '@tests/factories';

import {
  hasReachability,
  hasReachabilityScan,
  isReachabilityCompleted,
  isReachabilityNotRun,
  isReachabilityRunning,
  isSbomFileCompleted,
  scanStatusChip,
} from './file';

const { PENDING, IN_PROGRESS, COMPLETED, FAILED, SKIPPED, TIMED_OUT } =
  SBOM_REACHABILITY_SCAN_STATUS;

describe('scanStatusChip', () => {
  it('shows never initiated when the project has no SBOM file', () => {
    expect(scanStatusChip()).toEqual({ labelKey: 'chipStatus.neverInitiated', color: 'default' });
  });

  it('maps pending and in progress to warn, completed to success, failed to error', () => {
    expect(scanStatusChip(buildSbomFile({ status: SBOM_SCAN_STATUS.PENDING }))).toEqual({
      labelKey: 'chipStatus.pending',
      color: 'warn',
    });

    expect(scanStatusChip(buildSbomFile({ status: SBOM_SCAN_STATUS.IN_PROGRESS }))).toEqual({
      labelKey: 'chipStatus.inProgress',
      color: 'warn',
    });

    expect(scanStatusChip(buildSbomFile({ status: SBOM_SCAN_STATUS.COMPLETED }))).toEqual({
      labelKey: 'chipStatus.completed',
      color: 'success',
    });

    expect(scanStatusChip(buildSbomFile({ status: SBOM_SCAN_STATUS.FAILED }))).toEqual({
      labelKey: 'chipStatus.failed',
      color: 'error',
    });
  });

  it('reads a status the server adds later as pending', () => {
    expect(scanStatusChip({ status: 99 })).toEqual({
      labelKey: 'chipStatus.pending',
      color: 'warn',
    });
  });
});

describe('reachability of a scan', () => {
  const file = (reachabilityStatus: SbomFile['reachabilityStatus']) =>
    buildSbomFile({ reachabilityStatus });

  it('reads a queued or running analysis as running', () => {
    expect(isReachabilityRunning(file(PENDING))).toBe(true);
    expect(isReachabilityRunning(file(IN_PROGRESS))).toBe(true);
    expect(isReachabilityRunning(file(COMPLETED))).toBe(false);
    expect(isReachabilityRunning(file(null))).toBe(false);
  });

  it('reads a failed, skipped or timed out analysis as not run', () => {
    expect(isReachabilityNotRun(file(FAILED))).toBe(true);
    expect(isReachabilityNotRun(file(SKIPPED))).toBe(true);
    expect(isReachabilityNotRun(file(TIMED_OUT))).toBe(true);
    expect(isReachabilityNotRun(file(COMPLETED))).toBe(false);
  });

  it('has reachability unless there is no record or the run was skipped', () => {
    expect(hasReachabilityScan(file(null))).toBe(false);
    expect(hasReachabilityScan(file(SKIPPED))).toBe(true);
    expect(hasReachability(file(null))).toBe(false);
    expect(hasReachability(file(SKIPPED))).toBe(false);
    expect(hasReachability(file(FAILED))).toBe(true);
  });

  it('is completed only when the analysis finished with a result', () => {
    expect(isReachabilityCompleted(file(COMPLETED))).toBe(true);
    expect(isReachabilityCompleted(file(FAILED))).toBe(false);
    expect(isReachabilityCompleted(file(null))).toBe(false);
  });
});

describe('isSbomFileCompleted', () => {
  it('is true only for a scan that has completed', () => {
    expect(isSbomFileCompleted(buildSbomFile({ status: SBOM_SCAN_STATUS.COMPLETED }))).toBe(true);
    expect(isSbomFileCompleted(buildSbomFile({ status: SBOM_SCAN_STATUS.FAILED }))).toBe(false);
  });
});
