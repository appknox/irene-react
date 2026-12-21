import { http, HttpResponse } from 'msw';

import {
  PrivacyEndpoints,
  type ApiDangerousPermission,
  type ApiGeoLocation,
  type ApiPii,
  type ApiPrivacyProject,
  type ApiPrivacySettingsScanRequest,
  type ApiTracker,
} from '@irene/api/services/privacy';

import { FileEndpoints } from '@irene/api/services/file';
import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { ProjectEndpoints } from '@irene/api/services/project';

import {
  buildPrivacyRowFile,
  buildPrivacyRowProject,
  buildPrivacyScanRequest,
} from '@tests/factories';

import { buildAPITestURL, server } from '@tests/server';

/**
 * Wraps a list in the envelope the API answers a page with.
 *
 * @param results - Everything on the page.
 * @returns The page, with the total set to what was given.
 */
const buildDrfPage = <T>(results: T[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

/** What one app's findings screen is answered with, each part optional. */
export interface PrivacyAppDetailsFixture {
  privacyProject: ApiPrivacyProject;
  trackerRequest?: ApiPrivacySettingsScanRequest | null;
  permissionRequest?: ApiPrivacySettingsScanRequest | null;
  piiRequest?: ApiPrivacySettingsScanRequest | null;
  geoRequest?: ApiPrivacySettingsScanRequest | null;
  trackers?: ApiTracker[];
  permissions?: ApiDangerousPermission[];
  piiData?: ApiPii[];
  geoData?: ApiGeoLocation[];
  fileName?: string;
  packageName?: string;
}

/**
 * Answers a scan request, or reports that the scan was never asked for.
 *
 * A 404 is what the server says for a file no scan has run against, which the
 * screen reads as "not looked for" rather than as a failure.
 *
 * @param url - Where the scan is read from.
 * @param request - The scan, or nothing for one that never ran.
 */
function _mockScanRequest(url: string, request?: ApiPrivacySettingsScanRequest | null) {
  server.use(
    http.get(url, () =>
      request ? HttpResponse.json(request) : new HttpResponse(null, { status: 404 })
    )
  );
}

/**
 * Answers everything one app's findings screen reads.
 *
 * Every scan defaults to one that succeeded with no findings, so a test names
 * only the scan it is about.
 *
 * @param fixture - The app, its scans, and what each one found.
 */
export function mockPrivacyAppDetails({
  privacyProject,
  trackerRequest = buildPrivacyScanRequest(),
  permissionRequest = buildPrivacyScanRequest(),
  piiRequest = buildPrivacyScanRequest(),
  geoRequest = buildPrivacyScanRequest(),
  trackers = [],
  permissions = [],
  piiData = [],
  geoData = [],
  fileName = 'Test App',
  packageName = 'com.appknox.test',
}: PrivacyAppDetailsFixture) {
  const fileId = privacyProject.latest_file;

  server.use(
    http.get(buildAPITestURL(PrivacyEndpoints.project(privacyProject.id)), () =>
      HttpResponse.json(privacyProject)
    ),

    http.get(buildAPITestURL(ProjectEndpoints.detail(privacyProject.project)), () =>
      HttpResponse.json(
        buildPrivacyRowProject({ id: privacyProject.project, package_name: packageName })
      )
    ),

    http.get(buildAPITestURL(FileEndpoints.detail(fileId)), () =>
      HttpResponse.json(buildPrivacyRowFile({ id: fileId, name: fileName }))
    ),

    http.get(`*/${OrganizationEndpoints.aiFeatures('*')}`, () =>
      HttpResponse.json({ reporting: false, pii: true, knoxiq: false, ai_dast: false })
    ),

    http.get('*/world.json', () =>
      HttpResponse.json({
        features: [
          {
            properties: { name: 'IN', countryName: 'India' },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [70, 20],
                  [80, 20],
                  [80, 10],
                ],
              ],
            },
          },
          {
            properties: { name: 'BR', countryName: 'Brazil' },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [-50, -10],
                  [-40, -10],
                  [-40, -20],
                ],
              ],
            },
          },
        ],
      })
    )
  );

  _mockScanRequest(buildAPITestURL(PrivacyEndpoints.trackerRequest(fileId)), trackerRequest);
  _mockScanRequest(buildAPITestURL(PrivacyEndpoints.permissionRequest(fileId)), permissionRequest);
  _mockScanRequest(buildAPITestURL(PrivacyEndpoints.piiRequest(fileId)), piiRequest);
  _mockScanRequest(buildAPITestURL(PrivacyEndpoints.geoRequest(fileId)), geoRequest);

  if (trackerRequest) {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.trackerData(trackerRequest.id)), () =>
        HttpResponse.json(buildDrfPage(trackers))
      )
    );
  }

  if (permissionRequest) {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.permissionData(permissionRequest.id)), () =>
        HttpResponse.json(buildDrfPage(permissions))
      )
    );
  }

  if (piiRequest) {
    server.use(
      /* Answered as a plain list, which is what the server sends for these two. */
      http.get(buildAPITestURL(PrivacyEndpoints.piiData(piiRequest.id)), () =>
        HttpResponse.json(piiData)
      )
    );
  }

  if (geoRequest) {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.geoData(geoRequest.id)), () =>
        HttpResponse.json(geoData)
      )
    );
  }
}
