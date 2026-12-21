import { describe, expect, it } from 'vitest';

import { ENUMS } from '@irene/enums';
import { buildPrivacyScanRequest } from '@tests/factories';

import { buildPrivacyNotes } from './scan-notes';

const settled = { status: ENUMS.PM_PII_STATUS.SUCCESS };

const ids = (notes: ReturnType<typeof buildPrivacyNotes>) => notes.map((note) => note.id);

describe('buildPrivacyNotes', () => {
  it('says nothing where the scans answer the current settings', () => {
    expect(buildPrivacyNotes({ isPiiUnread: false, isGeoUnread: false })).toEqual([]);
  });

  it('reports settings that changed after each scan ran', () => {
    const notes = buildPrivacyNotes({
      piiRequest: buildPrivacyScanRequest({ ...settled, settings_outdated: true }),
      geoRequest: buildPrivacyScanRequest({ ...settled, settings_outdated: true }),
      isPiiUnread: false,
      isGeoUnread: false,
    });

    expect(ids(notes)).toEqual(['geo-settings', 'pii-settings']);
  });

  it('reports a personal-data scan that covered only the binary', () => {
    const notes = buildPrivacyNotes({
      piiRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.PARTIAL_SUCCESS }),
      isPiiUnread: false,
      isGeoUnread: false,
    });

    expect(ids(notes)).toEqual(['api-scan']);
  });

  it('reports a partial server-location scan once personal data has settled', () => {
    const notes = buildPrivacyNotes({
      piiRequest: buildPrivacyScanRequest(settled),
      geoRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.PARTIAL_SUCCESS }),
      isPiiUnread: false,
      isGeoUnread: false,
    });

    expect(ids(notes)).toEqual(['dast-scan']);
  });

  it('holds the server-location note back while personal data is pending', () => {
    const notes = buildPrivacyNotes({
      piiRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.PENDING }),
      geoRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.PARTIAL_SUCCESS }),
      isPiiUnread: false,
      isGeoUnread: false,
    });

    expect(ids(notes)).toEqual([]);
  });

  it('holds the server-location note back where personal data failed', () => {
    const notes = buildPrivacyNotes({
      piiRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.FAILED }),
      geoRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.PARTIAL_SUCCESS }),
      isPiiUnread: false,
      isGeoUnread: false,
    });

    expect(ids(notes)).toEqual([]);
  });

  it('reports findings added since the last visit, personal data first', () => {
    const notes = buildPrivacyNotes({ isPiiUnread: true, isGeoUnread: true });

    expect(ids(notes)).toEqual(['pii-updated', 'geo-updated']);
  });
});
