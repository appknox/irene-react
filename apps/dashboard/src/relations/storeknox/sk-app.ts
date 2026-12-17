import { useQuery } from '@tanstack/react-query';

import { ENUMS } from '@irene/enums';
import type { ApiSkApp, ApiSkAppMetadata } from '@irene/api/services/storeknox';

import { skOrganizationUserOptions } from '@/features/storeknox/queries/inventory';
import { useOrganization } from '@/hooks/use-organization';
import { relationState } from '@/relations/relation-state';

/*
  What a StoreKnox app record means, as functions of the record itself: the questions the screens
  ask of it, answered in one place so two of them cannot answer the same question differently.
  They stay plain functions because route guards and table column definitions ask them outside a
  component, and because they compose with each other.
*/

/** Whether store monitoring is still gathering its first results. */
export const storeMonitoringIsPending = (app: ApiSkApp) =>
  app.store_monitoring_status === ENUMS.SK_APP_MONITORING_STATUS.INITIALIZING;

/** Whether store monitoring is switched off. */
export const storeMonitoringIsDisabled = (app: ApiSkApp) =>
  app.store_monitoring_status === ENUMS.SK_APP_MONITORING_STATUS.DISABLED;

/** Whether store monitoring found a version on the store that Appknox has not scanned. */
export const storeMonitoringNeedsAction = (app: ApiSkApp) =>
  app.store_monitoring_status === ENUMS.SK_APP_MONITORING_STATUS.ACTION_NEEDED;

/** Whether store monitoring found every store version scanned. */
export const storeMonitoringHasNoActionNeeded = (app: ApiSkApp) =>
  app.store_monitoring_status === ENUMS.SK_APP_MONITORING_STATUS.NO_ACTION_NEEDED;

/** Whether fake-app detection is switched off. */
export const fakeAppDetectionIsDisabled = (app: ApiSkApp) =>
  app.fake_app_detection_status === ENUMS.SK_FAKE_APP_DETECTION_STATUS.DISABLED;

/** Whether fake-app detection is still gathering its first results. */
export const fakeAppDetectionIsInitializing = (app: ApiSkApp) =>
  app.fake_app_detection_status === ENUMS.SK_FAKE_APP_DETECTION_STATUS.INITIALIZING;

/** Whether fake-app detection found nothing. */
export const fakeAppDetectionHasNoResults = (app: ApiSkApp) =>
  app.fake_app_detection_status === ENUMS.SK_FAKE_APP_DETECTION_STATUS.NO_RESULTS;

/** Whether fake-app detection found copies of the app. */
export const fakeAppDetectionHasResults = (app: ApiSkApp) =>
  app.fake_app_detection_status === ENUMS.SK_FAKE_APP_DETECTION_STATUS.HAS_RESULTS;

/** Whether a member asked for the app, rather than auto-discovery finding it. */
export const isManuallyAdded = (app: ApiSkApp) => app.app_source === ENUMS.SK_DISCOVERY.MANUAL;

/** Whether the app is archived. irene requires both the date and the status. */
export const isArchived = (app: ApiSkApp) =>
  Boolean(app.archived_on) && app.app_status === ENUMS.SK_APP_STATUS.ARCHIVED;

/** Whether the app has gone from its store. */
export const isDecommissioned = (app: ApiSkApp) =>
  app.app_status === ENUMS.SK_APP_STATUS.DECOMMISSIONED;

/** Archived or decommissioned: no action can be taken on the app. */
export const isReadOnly = (app: ApiSkApp) => isArchived(app) || isDecommissioned(app);

/** Whether an archived app's lock period has passed, so it can be restored. */
export const canUnarchive = (app: ApiSkApp) =>
  Boolean(app.archived_on) &&
  app.unarchive_available_on !== null &&
  new Date(app.unarchive_available_on).getTime() < Date.now();

/** Whether a monitoring licence is held for the app. */
export const hasLicense = (app: ApiSkApp) => app.license_allocated > 0;

/** Monitoring is on and either check has found something to act on. */
export const needsAction = (app: ApiSkApp) =>
  app.monitoring_enabled && (storeMonitoringNeedsAction(app) || fakeAppDetectionHasResults(app));

/** Monitoring is on and either check is still gathering its first results. */
export const isInitializing = (app: ApiSkApp) =>
  app.monitoring_enabled && (storeMonitoringIsPending(app) || fakeAppDetectionIsInitializing(app));

/** Whether the details pages carry the warning banner above the header. */
export const showsDetailsBanner = (app: ApiSkApp) =>
  isArchived(app) || isDecommissioned(app) || !app.monitoring_enabled;

/** Monitoring is off and neither check has ever produced results to show. */
export const monitoringIsDisabledWithNoResults = (app: ApiSkApp) =>
  !app.monitoring_enabled && !app.has_fake_app_detection_data && !app.has_store_monitoring_data;

/* Anything carrying a store listing's platform: an inventory app, a request, or a search result mapped for a table. */
type _SkListing = { app_metadata: Pick<ApiSkAppMetadata, 'platform'> };

/** Whether the app is an Android listing. */
export const isAndroid = (app: _SkListing) => app.app_metadata.platform === ENUMS.PLATFORM.ANDROID;

/** Whether the app is an App Store listing. */
export const isIos = (app: _SkListing) => app.app_metadata.platform === ENUMS.PLATFORM.IOS;

/** Every question the screens ask of an app, false for an app that has not loaded. */
export function skAppStates(app: ApiSkApp | undefined) {
  const check = (state: (app: ApiSkApp) => boolean) => app !== undefined && state(app);

  return {
    isManuallyAdded: check(isManuallyAdded),
    isArchived: check(isArchived),
    isDecommissioned: check(isDecommissioned),
    isReadOnly: check(isReadOnly),
    canUnarchive: check(canUnarchive),
    hasLicense: check(hasLicense),
    needsAction: check(needsAction),
    isInitializing: check(isInitializing),
    monitoringIsDisabledWithNoResults: check(monitoringIsDisabledWithNoResults),
    showsDetailsBanner: check(showsDetailsBanner),
    isAndroid: check(isAndroid),
    isIos: check(isIos),
    storeMonitoringIsPending: check(storeMonitoringIsPending),
    storeMonitoringIsDisabled: check(storeMonitoringIsDisabled),
    storeMonitoringNeedsAction: check(storeMonitoringNeedsAction),
    storeMonitoringHasNoActionNeeded: check(storeMonitoringHasNoActionNeeded),
    fakeAppDetectionIsDisabled: check(fakeAppDetectionIsDisabled),
    fakeAppDetectionIsInitializing: check(fakeAppDetectionIsInitializing),
    fakeAppDetectionHasNoResults: check(fakeAppDetectionHasNoResults),
    fakeAppDetectionHasResults: check(fakeAppDetectionHasResults),
  };
}

/**
 * A StoreKnox app as a screen reads it: the record, every question that can be
 * asked of it, and the records it points at by id.
 *
 * A relation is only fetched when the screen asks for it, so a table row that
 * reads a state does not also fetch the member who asked for the app. The
 * predicates above are the same answers for a caller that is not a component,
 * such as a route guard or a table's column definitions.
 *
 * @param app - The app on screen, absent while it loads.
 * @param relations - Which related records to fetch; none by default.
 */
export function useSkApp(app: ApiSkApp | undefined, relations: { requester?: boolean } = {}) {
  const { selectedId } = useOrganization();
  const addedBy = app?.added_by;

  const shouldFetchRequester =
    relations.requester === true && app !== undefined && isManuallyAdded(app) && addedBy !== null;

  const requester = useQuery({
    ...skOrganizationUserOptions(selectedId(), addedBy ?? ''),
    enabled: shouldFetchRequester,
  });

  return {
    app,
    requester: requester.data,
    ...skAppStates(app),
    ...relationState([requester]),
  };
}
