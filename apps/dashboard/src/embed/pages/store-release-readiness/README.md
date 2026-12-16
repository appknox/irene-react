# Store Release Readiness, embedded in the Ember host

Four files, and all of them exist only because irene still owns the address:

| File             | What it does                                                                                                                                                                                                   |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.tsx`      | Declares the screen — its base path, its three pages, their trail, and the push-or-replace rule                                                                                                                |
| `pages.tsx`      | Reads the scan, the finding and the search off the screen's own router; draws the frame, which opens the list when irene's own link to it is clicked and reads the list again when an upload reaches analysing |
| `index.test.tsx` | Mounts the screen the way the host does and asserts it draws, moves and scrolls                                                                                                                                |
| `README.md`      | This file                                                                                                                                                                                                      |

The pages they render — `StoreReleaseReadinessListPage`,
`StoreReleaseReadinessScanResultsPage` and `StoreReleaseReadinessPolicyDetailsPage`
— live in `features/store-release-readiness/pages/` and take plain props. Nothing in
that folder imports this one. The upsell, `Upselling`, is registered on its own as
`StoreReleaseReadinessUpselling` and needs nothing from here.

For how the mounting works, read [`../../README.md`](../../README.md). This file is
only about taking it down.

## Removing the embed after the migration

When irene no longer serves `/dashboard/store-release-readiness`, the embed for this
module comes out in this order. Step 1 first, so nothing is loading the bundle while
the rest is deleted.

### 1. Ember stops mounting React

Delete, in `apps/irene/app/`:

- `components/store-release-readiness/embed-skeleton/` — the placeholders the host keeps up
- the `<ReactComponent>` in `templates/authenticated/dashboard/store-release-readiness.hbs`
  (the upsell) and in its three child templates

Then delete the module's Ember routes, controllers and templates under
`routes/`, `controllers/` and `templates/authenticated/dashboard/store-release-readiness/`.

An embedded screen is deliberately **not** in `REACT_OWNED_PATHS`, because the address
is still Ember's. Taking the embed out is what makes React own it, so this is the step
that adds `/dashboard/store-release-readiness` and `/dashboard/store-release-readiness/*`
to `packages/ember-bridge/src/migrated-routes.ts`, and turns the Store Release Readiness
cases in `match.test.ts` round — the proxy then hands the address over instead of irene
serving a route for it.

The host-wide mounting layer — `utils/react-embed.ts`, `modifiers/react-component.ts`,
`components/react-component/` — stays until the **last** embedded module goes.

### 2. Unregister the screen

In `../index.ts`, drop the `StoreReleaseReadiness` and `StoreReleaseReadinessUpselling`
entries from `EMBEDDABLE_PAGES`. `PAGE_SKELETONS` needs no change — this module
registers no skeleton there, because irene draws the placeholder itself.

### 3. Delete this folder

All four files. Nothing else in `apps/dashboard/src` imports them.

### 4. Unwind what the embed forced on the feature

These are the only places the embed shaped the module's own code:

- The three pages take `scanId`, `findingId`, `search` and `onSearchChange` as props
  so that two routers can supply them. With one host left, they can read their route
  with `getRouteApi` again and the wrappers in
  `routes/_authenticated/dashboard/store-release-readiness*.tsx` fold back to
  `component: <Page>`.
- `features/store-release-readiness/utils/finding-guard.ts` is shared so both routers
  guard a finding the same way. With one, it can move back into the finding route's
  `loader`.
- The upsell gate in `features/store-release-readiness/components/layout.tsx` is this
  app's own and stays; irene's template was the other gate.
- `features/upload-app/hooks/use-uploads-in-flight.ts` was lifted out of `UploadStatus`
  so the frame in `pages.tsx` could watch uploads made through irene's popover. With
  the top bar's `UploadStatus` the only caller, it can stay a hook or fold back in.
- `LIST_ROUTE_ID` in `features/store-release-readiness/hooks/use-refresh-scans-after-upload.ts`
  is the standalone list's id, which the embedded router's list happens to share; it
  needs no change.

### 5. Verify

```sh
grep -rn "StoreReleaseReadiness\b\|StoreReleaseReadinessUpselling\|EmbedSkeleton" apps/irene/app apps/dashboard/src/embed
pnpm --filter @irene/dashboard test
pnpm --filter @irene/ember-bridge test
pnpm --filter @irene/dashboard type-check
```

The first command returning nothing is the signal this module is fully out. If it was
the last embedded module, `../../README.md` lists what goes with the mounting layer
itself.
