import type { ApiSkFakeApp, ApiSkFakeAppCounts } from '@irene/api/services/storeknox';
import { ENUMS } from '@irene/enums';

/**
 * Whether a copy has been reviewed away; the server sets a reviewer for both ignoring
 * and adding to the inventory, so both statuses count.
 */
export function isFakeAppIgnored(app: Pick<ApiSkFakeApp, 'status'>) {
  return (
    app.status === ENUMS.SK_FAKE_APP_STATUS.IGNORED ||
    app.status === ENUMS.SK_FAKE_APP_STATUS.ADDED_TO_INVENTORY
  );
}

/** Whether a reviewer added the copy to the inventory as the app it points to. */
export function isFakeAppAddedToInventory(app: Pick<ApiSkFakeApp, 'status'>) {
  return app.status === ENUMS.SK_FAKE_APP_STATUS.ADDED_TO_INVENTORY;
}

/** Whether the copy may be added to the inventory; apkmody and aptoide listings cannot be monitored. */
export function canAddFakeAppToInventory(app: Pick<ApiSkFakeApp, 'store'>) {
  return app.store.identifier !== 'apkmody' && app.store.identifier !== 'aptoide';
}

/**
 * The AI's confidence as a rounded percentage; `null` when the server sent no numeric `final`
 * score.
 */
export function fakeAppConfidence(app: Pick<ApiSkFakeApp, 'ai_scores'>) {
  const final = app.ai_scores.final;

  return typeof final === 'number' && Number.isFinite(final) ? Math.round(final * 100) : null;
}

/** The copies still waiting for review: brand abuse plus fake apps, which leaves the ignored ones out. */
export function suspectedTotal(counts: ApiSkFakeAppCounts | null) {
  return counts ? counts.brand_abuse + counts.fake_app : 0;
}

/** A part as a percentage of the total; no suspected apps gives 0 rather than NaN. */
export function suspectedShare(part: number, total: number) {
  return total === 0 ? 0 : (part / total) * 100;
}

/** Whether detection has found anything at all, ignored copies included. */
export function hasSuspectedApps(counts: ApiSkFakeAppCounts | null) {
  return counts !== null && counts.brand_abuse + counts.fake_app + counts.ignored > 0;
}

/**
 * A suspected copy as a screen reads it: the record and every question that can
 * be asked of it.
 *
 * @param app - The copy on screen, absent while it loads.
 */
export function useSkFakeApp(app: ApiSkFakeApp | undefined) {
  return {
    app,
    isIgnored: app !== undefined && isFakeAppIgnored(app),
    isAddedToInventory: app !== undefined && isFakeAppAddedToInventory(app),
    canAddToInventory: app !== undefined && canAddFakeAppToInventory(app),
    confidence: app === undefined ? null : fakeAppConfidence(app),
  };
}
