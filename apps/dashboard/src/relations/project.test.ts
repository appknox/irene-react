import { describe, expect, it } from 'vitest';

import {
  hasFiles,
  hasMultipleFiles,
  hasRowActions,
  isAndroid,
  isIos,
  isLegacyKnoxIqScan,
  isManualScanAvailable,
  isWindows,
  manualScanIsRequested,
  projectStates,
  showsUnknownAnalysis,
} from '@/relations/project';

import { ENUMS } from '@irene/enums';
import { buildProject, buildProjectLastFile, buildProjectWithoutFile } from '@tests/factories';

describe('what a project holds', () => {
  it('knows whether anything has been uploaded to it', () => {
    expect(hasFiles(buildProject())).toBe(true);
    expect(hasFiles(buildProjectWithoutFile())).toBe(false);
  });

  it('knows whether there is more than one upload to compare', () => {
    expect(hasMultipleFiles(buildProject({ file_count: 2 }))).toBe(true);
    expect(hasMultipleFiles(buildProject({ file_count: 1 }))).toBe(false);
  });

  it('withholds the row actions from a file with no icon, as irene does', () => {
    const withIcon = buildProject({
      last_file: buildProjectLastFile({ icon_url: 'https://example.test/icon.png' }),
    });

    expect(hasRowActions(withIcon)).toBe(true);

    expect(hasRowActions(buildProject({ last_file: buildProjectLastFile({ icon_url: '' }) }))).toBe(
      false
    );

    expect(hasRowActions(buildProjectWithoutFile())).toBe(false);
  });
});

describe('which platform a project is for', () => {
  it.each([
    ['Android', ENUMS.PLATFORM.ANDROID, ENUMS.PLATFORM.IOS, isAndroid],
    ['iOS', ENUMS.PLATFORM.IOS, ENUMS.PLATFORM.ANDROID, isIos],
    ['Windows', ENUMS.PLATFORM.WINDOWS, ENUMS.PLATFORM.ANDROID, isWindows],
  ])('recognises %s and nothing else', (_, platform, other, check) => {
    expect(check(buildProject({ platform }))).toBe(true);
    expect(check(buildProject({ platform: other }))).toBe(false);
  });
});

describe('what the organization has bought', () => {
  it('gates the penetration-test row on the project', () => {
    expect(isManualScanAvailable(buildProject({ is_manual_scan_available: true }))).toBe(true);
    expect(isManualScanAvailable(buildProject({ is_manual_scan_available: false }))).toBe(false);
  });

  it('gates the untested severity on the project', () => {
    expect(showsUnknownAnalysis(buildProject({ show_unknown_analysis: true }))).toBe(true);
    expect(showsUnknownAnalysis(buildProject({ show_unknown_analysis: false }))).toBe(false);
  });
});

describe('what the last upload is waiting on', () => {
  it('counts a penetration test as requested only while it is unfinished', () => {
    expect(
      manualScanIsRequested(
        buildProjectLastFile({ manual: ENUMS.MANUAL.REQUESTED, is_manual_done: false })
      )
    ).toBe(true);

    expect(
      manualScanIsRequested(
        buildProjectLastFile({ manual: ENUMS.MANUAL.REQUESTED, is_manual_done: true })
      )
    ).toBe(false);

    expect(
      manualScanIsRequested(
        buildProjectLastFile({ manual: ENUMS.MANUAL.NONE, is_manual_done: false })
      )
    ).toBe(false);
  });

  it('knows a scan from before KnoxIQ, which is what can still be compared', () => {
    expect(
      isLegacyKnoxIqScan(buildProjectLastFile({ knoxiq_status: ENUMS.KNOXIQ_SCAN_STATUS.LEGACY }))
    ).toBe(true);

    expect(
      isLegacyKnoxIqScan(
        buildProjectLastFile({ knoxiq_status: ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED })
      )
    ).toBe(false);
  });
});

describe('projectStates', () => {
  it('answers every question of the project it is given', () => {
    const project = buildProject({
      platform: ENUMS.PLATFORM.IOS,
      file_count: 3,
      is_manual_scan_available: true,
      show_unknown_analysis: true,
    });

    expect(projectStates(project)).toMatchObject({
      hasFiles: true,
      hasMultipleFiles: true,
      isIos: true,
      isAndroid: false,
      isManualScanAvailable: true,
      showsUnknownAnalysis: true,
    });
  });

  it('answers false to all of them for a project that has not loaded', () => {
    expect(Object.values(projectStates(undefined)).every((state) => state === false)).toBe(true);
  });
});
