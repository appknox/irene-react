import { faker } from '@faker-js/faker';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildRaspAppRow,
  buildRaspBuildRow,
  buildRaspCapabilities,
  buildRaspCapabilityRow,
  buildRaspProfile,
  buildSession,
} from '@tests/factories';

import { RASP_BUILD_POLL_LIMIT, raspAppsKeys } from '@/features/rasp/queries/apps';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspAppsSection, mockRaspBuildUpload, RASP_APPS_URLS } from '@tests/rasp/apps';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const PROTECT = '/dashboard/rasp/apps/protect';
const WALLET = buildRaspAppRow({ appId: 'com.example.wallet', platform: 'android' });
const RETAIL = buildRaspAppRow({ appId: 'com.example.retail', platform: 'android' });
const IOS_ONLY = buildRaspAppRow({ appId: 'com.example.ios', platform: 'ios' });

/** A release binary the member picks. */
const binary = (name = 'wallet-release.apk') => new File(['apk bytes'], name);

const fileInput = () => {
  const input = document.querySelector<HTMLInputElement>('[data-test-rasp-protect-file-input]');

  if (!input) {
    throw new Error('The file input is not on screen.');
  }

  return input;
};

const step = (name: string) => document.querySelector(`[data-test-rasp-protect-step="${name}"]`);
const button = (name: string) => screen.getByRole('button', { name });

/** Opens the flow and waits for the apps it offers. */
const openProtect = async (search = '') => {
  const rendered = await renderAtRoute(`${PROTECT}${search}`);

  await screen.findByRole('heading', { level: 1, name: akMT('rasp.apps.protect.title') });

  return rendered;
};

/** Picks a binary, then walks to the review. */
const walkToReview = async (file = binary()) => {
  await userEvent.upload(fileInput(), file);
  await userEvent.click(button(akMT('rasp.apps.protect.continue')));
  await userEvent.click(button(akMT('rasp.apps.protect.continue')));
};

describe('RaspProtectPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('the capabilities', () => {
    it('shows what the first Android app may claim before any choice', async () => {
      const capabilities = buildRaspCapabilities({
        items: [
          buildRaspCapabilityRow({ mode: 'operation-denial', requiresHostHook: true }),
          buildRaspCapabilityRow({ mode: 'detect' }),
        ],
      });

      let askedFor = '';

      mockRaspAppsSection({ apps: [IOS_ONLY, WALLET, RETAIL], capabilities });

      server.use(
        http.get(RASP_APPS_URLS.appCapabilities, ({ request }) => {
          askedFor = decodeURIComponent(new URL(request.url).pathname);

          return HttpResponse.json(capabilities);
        })
      );

      await openProtect();

      expect(
        await screen.findByText(akMT('rasp.apps.capabilities.carrierDerived'))
      ).toBeInTheDocument();

      expect(askedFor).toContain(`/apps/${WALLET.appId}/capabilities`);

      const counts = document.querySelector('[data-test-rasp-capability-counts]');

      expect(counts).toHaveTextContent(akMT('rasp.apps.capabilities.measured', { count: 2 }));

      expect(counts).toHaveTextContent(
        akMT('rasp.apps.capabilities.preventionCandidates', { count: 1 })
      );

      expect(counts).toHaveTextContent(
        akMT('rasp.apps.capabilities.requiringHostHook', { count: 1 })
      );

      expect(counts).toHaveTextContent(akMT('rasp.apps.capabilities.verified', { count: 0 }));

      expect(
        screen.getByText(akMT('rasp.apps.capabilities.summary', { count: 2 }))
      ).toBeInTheDocument();
    });

    it('lists every entry, labelled, when the member opens them', async () => {
      const [hooked, plain] = [
        buildRaspCapabilityRow({ requiresHostHook: true }),
        buildRaspCapabilityRow({ support: 'unverified' }),
      ];

      mockRaspAppsSection({
        apps: [WALLET],
        capabilities: buildRaspCapabilities({ items: [hooked, plain] }),
      });

      await openProtect();

      await userEvent.click(
        await screen.findByRole('button', {
          name: akMT('rasp.apps.capabilities.entries', { count: 2 }),
        })
      );

      const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);

      expect(rows[0]).toHaveTextContent(hooked.id);
      expect(rows[0]).toHaveTextContent(akMT('rasp.apps.capabilities.requiresHostHook'));

      expect(rows[0]).toHaveTextContent(
        `${hooked.evidenceRef.source}@${hooked.evidenceRef.commit.slice(0, 8)}`
      );

      expect(rows[1]).toHaveTextContent(akMT('rasp.apps.capabilities.noHostHook'));

      expect(rows[1].querySelector('[data-test-rasp-status-chip="warned"]')).toHaveTextContent(
        'unverified'
      );
    });

    it('says the carrier is unknown until the build derives it', async () => {
      mockRaspAppsSection({
        apps: [WALLET],
        capabilities: buildRaspCapabilities({ carrierState: 'unknown' }),
      });

      await openProtect();

      expect(
        await screen.findByText(akMT('rasp.apps.capabilities.carrierUnknown'))
      ).toBeInTheDocument();
    });

    it("quotes the catalog's refusal", async () => {
      mockRaspAppsSection({ apps: [WALLET] });
      server.use(http.get(RASP_APPS_URLS.appCapabilities, () => raspRefusal(404, 'app_not_found')));

      await openProtect();

      expect(await screen.findByText('404 app_not_found')).toBeInTheDocument();
    });
  });

  describe('the binary', () => {
    it('opens on the app it was asked for', async () => {
      mockRaspAppsSection({ apps: [WALLET, RETAIL] });

      await openProtect(`?app=${RETAIL.appId}`);

      expect(
        await screen.findByRole('combobox', { name: akMT('rasp.apps.protect.androidApp') })
      ).toHaveTextContent(`${RETAIL.appId} · android`);
    });

    it('offers only Android apps, and lets the member choose another', async () => {
      mockRaspAppsSection({ apps: [WALLET, RETAIL, IOS_ONLY] });

      await openProtect();

      const select = await screen.findByRole('combobox', {
        name: akMT('rasp.apps.protect.androidApp'),
      });

      await waitFor(() => expect(select).toHaveTextContent(WALLET.appId));
      await userEvent.click(select);

      expect(
        screen.queryByRole('option', { name: `${IOS_ONLY.appId} · ios` })
      ).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('option', { name: `${RETAIL.appId} · android` }));

      expect(select).toHaveTextContent(RETAIL.appId);
    });

    it('asks for an Android app to be registered when there is none, and goes no further', async () => {
      mockRaspAppsSection({ apps: [IOS_ONLY] });

      await openProtect();

      expect(await screen.findByText(akMT('rasp.apps.protect.noAndroidApps'))).toBeInTheDocument();

      await userEvent.upload(fileInput(), binary());

      expect(button(akMT('rasp.apps.protect.continue'))).toBeDisabled();
      expect(document.querySelector('[data-test-rasp-capability-counts]')).not.toBeInTheDocument();
    });

    it('refuses a file that is not an APK or AAB', async () => {
      mockRaspAppsSection({ apps: [WALLET] });

      await openProtect();

      await userEvent.upload(fileInput(), binary('wallet.ipa'), { applyAccept: false });

      expect(await screen.findByText(akMT('rasp.apps.protect.wrongBinary'))).toBeInTheDocument();
      expect(button(akMT('rasp.apps.protect.continue'))).toBeDisabled();
    });

    it('shows the chosen binary, and lets the member choose again', async () => {
      mockRaspAppsSection({ apps: [WALLET] });

      await openProtect();

      await userEvent.upload(fileInput(), binary('wallet.aab'));

      const chosen = document.querySelector('[data-test-rasp-protect-file]');

      expect(chosen).toHaveTextContent('wallet.aab');
      expect(chosen).toHaveTextContent(akMT('rasp.apps.protect.fileSize', { size: '0.0' }));

      await userEvent.click(button(akMT('rasp.apps.protect.changeFile')));

      expect(document.querySelector('[data-test-rasp-protect-dropzone]')).toBeInTheDocument();
    });

    it('takes a binary dropped on it', async () => {
      mockRaspAppsSection({ apps: [WALLET] });

      await openProtect();

      const dropzone = document.querySelector('[data-test-rasp-protect-dropzone]');

      if (!dropzone) {
        throw new Error('The drop zone is not on screen.');
      }

      fireEvent.dragOver(dropzone);
      fireEvent.dragLeave(dropzone);
      fireEvent.drop(dropzone, { dataTransfer: { files: [binary('dropped.apk')] } });

      await waitFor(() =>
        expect(document.querySelector('[data-test-rasp-protect-file]')).toHaveTextContent(
          'dropped.apk'
        )
      );
    });

    it('ignores a drop that carried no file', async () => {
      mockRaspAppsSection({ apps: [WALLET] });

      await openProtect();

      const dropzone = document.querySelector('[data-test-rasp-protect-dropzone]');

      if (!dropzone) {
        throw new Error('The drop zone is not on screen.');
      }

      fireEvent.drop(dropzone, { dataTransfer: { files: [] } });

      expect(document.querySelector('[data-test-rasp-protect-dropzone]')).toBeInTheDocument();
    });
  });

  describe('the steps', () => {
    it('walks from the binary to the options and the review, and back', async () => {
      const profile = buildRaspProfile({ revision: 5 });

      mockRaspAppsSection({ apps: [WALLET], profiles: [profile] });

      await openProtect();

      expect(step('binary')).toHaveAttribute('aria-current', 'step');
      expect(button(akMT('rasp.apps.protect.back'))).toBeDisabled();

      await userEvent.upload(fileInput(), binary());
      await userEvent.click(button(akMT('rasp.apps.protect.continue')));

      expect(step('protections')).toHaveAttribute('aria-current', 'step');

      await userEvent.click(
        screen.getByRole('radio', { name: new RegExp(akMT('rasp.apps.protect.protective')) })
      );

      await userEvent.click(screen.getByRole('radio', { name: new RegExp(profile.name) }));

      expect(screen.getByText(akMT('rasp.apps.protect.profileSelected'))).toBeInTheDocument();

      expect(
        screen.getByText(
          akMT('rasp.apps.protect.profileRevision', {
            description: profile.description,
            revision: 5,
          })
        )
      ).toBeInTheDocument();

      await userEvent.click(button(akMT('rasp.apps.protect.continue')));

      const review = () => document.querySelector('[data-test-rasp-key-values]');

      expect(review()).toHaveTextContent('wallet-release.apk');
      expect(review()).toHaveTextContent(WALLET.appId);
      expect(review()).toHaveTextContent(akMT('rasp.apps.protect.protectiveSummary'));
      expect(review()).toHaveTextContent(profile.name);

      await userEvent.click(button(akMT('rasp.apps.protect.back')));

      await userEvent.click(
        screen.getByRole('radio', { name: new RegExp(akMT('rasp.apps.protect.monitor')) })
      );

      await userEvent.click(
        screen.getByRole('radio', { name: new RegExp(akMT('rasp.apps.protect.noProfile')) })
      );

      await userEvent.click(button(akMT('rasp.apps.protect.continue')));

      expect(review()).toHaveTextContent(akMT('rasp.apps.protect.monitorSummary'));
      expect(review()).toHaveTextContent(akMT('rasp.apps.protect.noProfileSummary'));

      await userEvent.click(button(akMT('rasp.apps.protect.back')));
      await userEvent.click(button(akMT('rasp.apps.protect.back')));

      expect(step('binary')).toHaveAttribute('aria-current', 'step');
    });

    it('names a profile without a pinned revision by its description alone', async () => {
      const profile = buildRaspProfile({ revision: 0 });

      mockRaspAppsSection({ apps: [WALLET], profiles: [profile] });

      await openProtect();

      await userEvent.upload(fileInput(), binary());
      await userEvent.click(button(akMT('rasp.apps.protect.continue')));

      expect(await screen.findByText(profile.description)).toBeInTheDocument();
    });
  });

  describe('starting the build', () => {
    it('uploads the binary for the app, then follows the build by its id in the address', async () => {
      const build = buildRaspBuildRow({ status: 'ok' });
      const uploads = mockRaspBuildUpload(build.id);

      mockRaspAppsSection({ apps: [WALLET], build });

      const { router } = await openProtect();

      await walkToReview();
      await userEvent.click(button(akMT('rasp.apps.protect.startBuild')));

      await waitFor(() => expect(router.state.location.search).toEqual({ build: build.id }));

      expect(uploads).toHaveLength(1);
      expect(decodeURIComponent(uploads[0].url)).toContain(`/apps/${WALLET.appId}/builds`);
      expect(uploads[0].idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);

      expect(await screen.findByText(akMT('rasp.apps.protect.result.ready'))).toBeInTheDocument();
      expect(step('build')).toHaveAttribute('aria-current', 'step');
    });

    it('states a licence refusal by its reason, and retries the same request with the same key', async () => {
      const uploads: Array<string | null> = [];
      let refused = true;

      mockRaspAppsSection({ apps: [WALLET] });

      server.use(
        http.post(RASP_APPS_URLS.appBuilds, ({ request }) => {
          uploads.push(request.headers.get('x-idempotency-key'));

          return refused
            ? raspRefusal(402, 'license_expired', 'The licence ended.')
            : HttpResponse.json({ buildId: 'b-1', status: 'queued' }, { status: 202 });
        })
      );

      await openProtect();
      await walkToReview();

      await userEvent.click(button(akMT('rasp.apps.protect.startBuild')));

      expect(await screen.findByText('license_expired — The licence ended.')).toBeInTheDocument();

      refused = false;
      await userEvent.click(button(akMT('rasp.apps.protect.startBuild')));

      await waitFor(() => expect(uploads).toHaveLength(2));
      expect(uploads[1]).toBe(uploads[0]);
    });

    it('starts a new request under a new key once anything about it changed', async () => {
      const uploads: Array<string | null> = [];

      mockRaspAppsSection({ apps: [WALLET] });

      server.use(
        http.post(RASP_APPS_URLS.appBuilds, ({ request }) => {
          uploads.push(request.headers.get('x-idempotency-key'));

          return raspRefusal(503, 'busy');
        })
      );

      await openProtect();
      await walkToReview();
      await userEvent.click(button(akMT('rasp.apps.protect.startBuild')));
      await screen.findByText('busy');

      await userEvent.click(button(akMT('rasp.apps.protect.back')));

      await userEvent.click(
        screen.getByRole('radio', { name: new RegExp(akMT('rasp.apps.protect.protective')) })
      );

      await userEvent.click(button(akMT('rasp.apps.protect.continue')));
      await userEvent.click(button(akMT('rasp.apps.protect.startBuild')));

      await waitFor(() => expect(uploads).toHaveLength(2));
      expect(uploads[1]).not.toBe(uploads[0]);
    });

    it('pins the chosen profile revision to the build', async () => {
      const profile = buildRaspProfile({ revision: 4 });
      let body = '';

      mockRaspAppsSection({ apps: [WALLET], profiles: [profile] });

      server.use(
        http.post(RASP_APPS_URLS.appBuilds, async ({ request }) => {
          body = await request.text();

          return HttpResponse.json({ buildId: 'b-1', status: 'queued' }, { status: 202 });
        })
      );

      await openProtect();

      await userEvent.upload(fileInput(), binary());
      await userEvent.click(button(akMT('rasp.apps.protect.continue')));
      await userEvent.click(screen.getByRole('radio', { name: new RegExp(profile.name) }));
      await userEvent.click(button(akMT('rasp.apps.protect.continue')));
      await userEvent.click(button(akMT('rasp.apps.protect.startBuild')));

      /* The multipart parts, each as `name="field"` followed by its value. */
      const sent: Record<string, string> = {
        profileId: profile.id,
        revision: '4',
        protectionMode: 'monitor',
      };

      const part = (name: string) => new RegExp(`name="${name}"\\s+${sent[name]}`);

      await waitFor(() => expect(body).toMatch(part('profileId')));
      expect(body).toMatch(part('revision'));
      expect(body).toMatch(part('protectionMode'));
    });

    it('tells a member without enrollments:write that starting is refused, and does not offer it', async () => {
      mockRaspMe({ scopes: ['apps:read'] });
      mockRaspAppsSection({ apps: [WALLET] });

      await openProtect();

      expect(await screen.findByText(akMT('rasp.apps.protect.notAllowed'))).toBeInTheDocument();

      await walkToReview();

      expect(button(akMT('rasp.apps.protect.startBuild'))).toBeDisabled();
    });
  });

  describe('following a build', () => {
    it('resumes the build in the address after a refresh, stage by stage', async () => {
      const build = buildRaspBuildRow({
        status: 'running',
        stages: [
          { name: 'upload', state: 'done' },
          { name: 'wrap', state: 'running' },
          { name: 'sign', state: 'failed' },
        ],
      });

      mockRaspAppsSection({ apps: [WALLET], build });

      await openProtect(`?build=${build.id}`);

      expect(await screen.findByText(akMT('rasp.apps.protect.result.title'))).toBeInTheDocument();

      expect(
        document.querySelector(
          '[data-test-rasp-build-stage="upload"] [data-test-rasp-status-chip="ok"]'
        )
      ).toBeInTheDocument();

      expect(
        document.querySelector(
          '[data-test-rasp-build-stage="wrap"] [data-test-rasp-status-chip="off"]'
        )
      ).toBeInTheDocument();

      expect(
        document.querySelector(
          '[data-test-rasp-build-stage="sign"] [data-test-rasp-status-chip="blocked"]'
        )
      ).toBeInTheDocument();

      expect(screen.getByText(akMT('rasp.common.live'))).toBeInTheDocument();
      expect(screen.queryByText(akMT('rasp.apps.protect.result.ready'))).not.toBeInTheDocument();
    });

    it.each([
      ['ok', 'rasp.apps.protect.result.completed'],
      ['failed', 'rasp.apps.protect.result.failed'],
      ['running', 'rasp.apps.protect.result.running'],
      ['queued', 'rasp.apps.protect.result.queued'],
    ] as const)(
      'says what the wrapper is doing with a %s build that reports no stages',
      async (status, message) => {
        mockRaspAppsSection({ apps: [WALLET], build: buildRaspBuildRow({ status, stages: [] }) });

        await openProtect('?build=b-1');

        expect(await screen.findByText(akMT(message))).toBeInTheDocument();
      }
    );

    it("shows a failed build's error and offers nothing to download", async () => {
      const build = buildRaspBuildRow({
        status: 'failed',
        error: 'wrapper_failed: unsupported_abi',
        report: null,
      });

      mockRaspAppsSection({ apps: [WALLET], build });

      await openProtect(`?build=${build.id}`);

      expect(await screen.findByText(build.error)).toBeInTheDocument();

      expect(
        screen.queryByRole('button', { name: akMT('rasp.apps.protect.result.download') })
      ).not.toBeInTheDocument();

      expect(screen.getByText(akMT('rasp.apps.protect.result.reportNone'))).toBeInTheDocument();
    });

    it('describes the finished build, and marks it behind when its profile moved on', async () => {
      const profile = buildRaspProfile({ revision: 4 });

      const build = buildRaspBuildRow({
        status: 'warn',
        protectionMode: 'protective',
        profile: profile.name,
        profileId: profile.id,
        profileRevision: 3,
        report: { checks: 'passed' },
      });

      mockRaspAppsSection({ apps: [WALLET], build, profiles: [profile] });

      await openProtect(`?build=${build.id}`);

      expect(await screen.findByText(akMT('rasp.apps.protect.result.behind'))).toBeInTheDocument();

      const facts = document.querySelector(
        '[data-test-rasp-build-result] [data-test-rasp-key-values]'
      );

      expect(facts).toHaveTextContent(`${build.sourceName} (${build.sourceSha256.slice(0, 16)}…)`);
      expect(facts).toHaveTextContent(`${build.outputName} (${build.outputSha256.slice(0, 16)}…)`);
      expect(facts).toHaveTextContent(akMT('rasp.apps.protect.protective'));

      expect(facts).toHaveTextContent(
        akMT('rasp.apps.protect.result.profileAt', { profile: profile.name, revision: 3 })
      );

      expect(facts).toHaveTextContent(akMT('rasp.apps.protect.result.reportAttached'));
    });

    it('downloads the protected build under its output name', async () => {
      const build = buildRaspBuildRow({ status: 'ok', outputName: 'wallet-protected.apk' });
      const saved: string[] = [];

      mockRaspAppsSection({ apps: [WALLET], build });
      server.use(http.get(RASP_APPS_URLS.buildArtefact, () => new HttpResponse('protected bytes')));

      URL.createObjectURL = vi.fn(() => 'blob:protected');
      URL.revokeObjectURL = vi.fn();

      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement
      ) {
        saved.push(this.download);
      });

      await openProtect(`?build=${build.id}`);

      await userEvent.click(
        await screen.findByRole('button', { name: akMT('rasp.apps.protect.result.download') })
      );

      await waitFor(() => expect(saved).toEqual(['wallet-protected.apk']));
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:protected');
    });

    it("quotes the artefact's refusal", async () => {
      mockRaspAppsSection({ apps: [WALLET], build: buildRaspBuildRow({ status: 'ok' }) });

      server.use(
        http.get(RASP_APPS_URLS.buildArtefact, () => raspRefusal(410, 'artefact_expired'))
      );

      await openProtect('?build=b-1');

      await userEvent.click(
        await screen.findByRole('button', { name: akMT('rasp.apps.protect.result.download') })
      );

      expect(await screen.findByText('artefact_expired')).toBeInTheDocument();
    });

    it('copies the report for the member', async () => {
      const user = userEvent.setup();
      const report = { checks: faker.lorem.word() };

      mockRaspAppsSection({ apps: [WALLET], build: buildRaspBuildRow({ status: 'ok', report }) });

      await openProtect('?build=b-1');

      await user.click(
        await screen.findByRole('button', { name: akMT('rasp.apps.protect.result.copyReport') })
      );

      expect(
        await screen.findByText(akMT('rasp.apps.protect.result.reportCopied'))
      ).toBeInTheDocument();

      await expect(navigator.clipboard.readText()).resolves.toBe(JSON.stringify(report, null, 2));
    });

    it('stands a placeholder in while the build is read', async () => {
      mockRaspAppsSection({ apps: [WALLET] });
      server.use(http.get(RASP_APPS_URLS.build, () => delay('infinite')));

      await openProtect('?build=b-1');

      expect(await screen.findByText(akMT('rasp.apps.protect.loadingBuild'))).toBeInTheDocument();
    });

    it("quotes the build's refusal", async () => {
      mockRaspAppsSection({ apps: [WALLET] });

      server.use(
        http.get(RASP_APPS_URLS.build, () => raspRefusal(404, 'build_not_found', 'No such build.'))
      );

      await openProtect('?build=b-1');

      expect(await screen.findByText('build_not_found — No such build.')).toBeInTheDocument();
    });

    it('stops waiting, and says so, once a build has not settled in the window', async () => {
      mockRaspAppsSection({ apps: [WALLET], build: buildRaspBuildRow({ status: 'queued' }) });

      const { queryClient } = await openProtect('?build=b-1');

      await screen.findByText(akMT('rasp.apps.protect.result.title'));

      const [query] = queryClient
        .getQueryCache()
        .findAll({ predicate: ({ queryKey }) => queryKey.at(-1) === 'b-1' });

      expect(query?.queryKey).toEqual(raspAppsKeys.build(String(query?.queryKey[1]), 'b-1'));

      act(() =>
        query?.setState({ dataUpdateCount: RASP_BUILD_POLL_LIMIT, dataUpdatedAt: Date.now() })
      );

      expect(await screen.findByText(akMT('rasp.apps.protect.didNotSettle'))).toBeInTheDocument();
    });
  });
});
