# The SBOM pages, embedded in the Ember host

These files exist only because irene still owns the address:

| File                  | What it does                                                                       |
| --------------------- | ---------------------------------------------------------------------------------- |
| `index.tsx`           | Declares the screen: its base path, its pages and the push-or-replace rule         |
| `component-routes.ts` | The component details and insights, which need a loader                            |
| `pages.tsx`           | Reads the filters off the screen's own router and supplies the embedded navigation |
| `host-crossing.ts`    | Hands every move from one of irene's SBOM routes to another back to irene          |
| `in-place-moves.ts`   | The moves about one component that stay on the screen, and their address           |
| `mount-path.ts`       | Where irene mounted the screen, which is where it still believes it is             |
| `use-host-mount.ts`   | Takes the screen down on a step to or from the insights, which irene mounts apart  |
| `screen-addresses.ts` | Which addresses are the screen's, for its declaration and for `useHostMount`       |
| `insights-step.ts`    | Leaves the open vulnerability in the recorded trail, for irene to read             |
| `inventory-step.ts`   | Leaves the inventory's search there too, and remembers it for the apps list        |
| `list-step.ts`        | Leaves the apps list's and past analyses' view for irene, and remembers the latter |
| `use-stepped-away.ts` | Runs as Back or Forward leaves a page, before irene hears of the step              |
| `*.test.tsx`          | Mount the screen the way the host does; `component-moves` under a stand-in router  |

Every SBOM page is React's. The upselling is a mount of its own, `../sbom-upselling.tsx`, which
irene's `sbom.hbs` draws in place of the open page. It has no address of its own and needs no router.
The `isSbomEnabled` gate that chooses between them, and the redirect of an organization that hides
its upsells, are irene's. Once the feature was asked for, the page calls the `onRequested` prop, and
irene's `controllers/authenticated/dashboard/sbom.ts` sends `FEATURE_REQUEST_EVENT`.

The pages it renders, `SbomAppsPage`, `SbomComponentInventoryPage`, `SbomAppScansPage`,
`SbomScanDetailsPage`, `SbomComponentDetailsPage` and `SbomComponentInsightsPage`, live in `features/sbom/pages/` and take plain props. Nothing in
those folders imports this one.

## How a reader moves between pages

irene's router does not hear of a page React opens in place, so while irene owns the routes and
the trail, a move between pages is always irene's to make:

- A page this screen holds (apps, inventory, past analyses, scan, component details, insights) is opened by the
  screen's own router, whether by a crumb, a link or `open()`. Its `beforeLoad` starts with
  `handOverCrossing`: a pathname other than the address's goes to `requestHostNavigation`,
  and the load never settles, so nothing is drawn or written before irene takes the screen
  down. irene may abandon the transition; the next navigation replaces the waiting one.
- A page the address already names (first mount, Back, Forward), and a screen with no host,
  open in place.
- Every other target (a file) goes to `requestHostNavigation` straight away.

### Moves about one component

irene keeps one mount for a component and the parent it is opened under, whichever tab is open,
and it drops a request for the page it believes it is on. So three moves of the same component
are the screen's own (`claimMove`), and irene does not hear of them:

- to the other tab, which pushes;
- to parent `0` from a parent the component does not have, which replaces. irene could only
  push it, and Back would return to the bad address;
- back to the component and parent irene mounted (`MountPathContext`), which pushes. After the
  replacement irene still believes it is there, so asking it would do nothing.

A pushed move to any other parent goes through irene. `open()` decides, since it is told whether
the move replaces; a `beforeLoad` sees the new location but not that. The address is written
before the router navigates, so `handOverCrossing` finds the page already named, as after Back.
The entry's `state.path` is written with it: Ember writes no address its state already names.

Back to an entry from before the last tab change, after a replaced parent, is a move to another
parent for irene, so the page is mounted and read again there.

### The insights

The insights are a page and a mount of their own, not a tab of the details, so every move to or
from them is irene's. It is asked for the address `sbomPath` gives, not for the router's own
spelling of it (a space as `+`).

A change of vulnerability replaces the address and irene is not told, so its controller holds the
one it opened at. What the "Reachability Insights" step returns to is therefore read back:

- left by a move irene makes, from the address, which is still the page's (`resetController`);
- left by Back or Forward, when the address is already another page's, from the recorded step, where
  `useInsightsStep` writes it as the page is unmounted. `SbomTrailRoute` reads that first.

irene unmounts a screen a tick after it hears Back or Forward, so the screen left hears the step
too and would read the next page beside the mount that is coming. Where either page is the insights,
`useHostMount` takes the page down for the skeleton from the step on. The other pages still cost
that extra read. A step to an address the screen does not draw (`screen-addresses.ts`) is irene's
alone: the screen stays as it is, however long irene takes. A page therefore drops a change made
once the address is another's, such as a search typed just before Back (`isAddressOf`).

### The inventory

A search, a type or a page replaces the address and irene is not told. Three things follow.

**The step.** "All Components" returns to the search the reader left. irene's `resetController`
reads it from the address, as for the insights. After Back or Forward it comes from the recorded
step instead, which `useInventoryStep` writes. The insights write theirs as they are unmounted; the
inventory cannot, since its `resetController` runs before that. So it listens for the step itself,
in the capture phase, which comes before irene's listener. irene's route reads it as the step begins
(`willTransition`), since the next page's trail may take its place before the route is left.

**The apps list.** "Component Search" opens the search last left. irene is asked by address, for
which Ember remembers no params, so `inventory-step.ts` remembers them until a reload.

**Notifications.** An SBOM notification searches the inventory from anywhere in irene, through
irene's `services/sbom-inventory.ts`. It keeps the type and page size and starts at the first page.
React's router reads each param as JSON, so the service quotes a name such as `1.10`, as that router
does. With the page already open:

- irene still believes the search it opened the page at, and its router does nothing for that one.
  The service then refreshes the route.
- After Back the address may already be another page's, which irene is still reading. The type and
  page size are then the ones irene's controller holds.
- The route's model is a new object for each move irene makes, and the template keys the mount by
  it, so the screen always opens at the address irene has just written.
- irene writes no address its entry's `state.path` already names, so a change writes that too
  (`writeScreenAddress`).

### The apps list and past analyses

A filter, a search or a page replaces the address and irene is not told, as in the inventory. What
the "SCA" step, the past analyses step and the sidebar return to is read back into irene's
controllers as either route is left (`resetController`):

- left by a move irene makes, from the address, which is still the list's;
- left by Back or Forward, when the address is already another page's, from session storage, under
  `irene:sbom-list-left`. `list-step.ts` writes the address there before irene hears of the step, and
  irene forgets it once read.

It is not left in the recorded trail, as the inventory's search is: the apps list is the top of the
trail, so the record made for it is empty and has no step to hold an address.

irene's `utils/sbom-list-view.ts` reads both lists, and the inventory's view shares its code. Every
SBOM route below the apps list, scan details included, is an `SbomTrailRoute`, which writes the view
into the step.

**Past analyses are per app.** irene keeps a page for each app, and the step takes it only where the
controller's app is the step's. "Past SCA Analyses" on a scan and in a row of the apps list ask irene
by address, for which Ember remembers no params, so `list-step.ts` remembers the page of each app
until a reload.

**"SCA" pressed with the list open.** The route's model is a new object for each move irene makes, and
the template keys the mount by it, so the list is mounted again at the address irene has just written.
A change made in React makes no move and keeps the mount. Where irene believes it is already at the
address asked for, its router does nothing: the list and its address stay as they are, and agree. The
entry's `state.path` is written with each change, or irene would leave the old address in place on
returning to the one the entry was opened at.

### Addresses this screen has no page for

Back or Forward to an address below a component that no page has can reach a screen that is still
up. `index.tsx` declares a page that draws nothing for `components/*`, so it does not fall into the
screen's redirect to the apps list, and irene draws its not-found page.

irene mounts the screen again when the scan or app changes on the same route: its templates
key `<ReactComponent>` by the record's id, and by the parent's too on a component. The scan
details controller reads the view back from the address when its route is left
(`resetController`), and the scan details, component details, insights and past analyses routes record it in the
trail (`SbomTrailRoute`), so the scan's crumb returns to the view the reader had. Left by Back or
Forward, the address is already another page's, so the scan's controller keeps what irene set on
entry.

For how the mounting works, read [`../../README.md`](../../README.md). This file is
only about taking it down.

## irene's components that nothing draws

Of irene's `components/sbom/`, these are drawn by nothing now. They can go in one change, whether or
not the embed does, with their tests and their variables in `styles/_component-variables.scss`:

- `app-list` (all but `filter-selected-item`), `app-platform`, `app-scan`, `scan-status` and
  `summary-header`. The types `SbomAppQueryParam` and `SbomAppScanQueryParam` are all the apps and
  app-scans routes still export for them;
- `scan-details` (all but `skeleton-loader`, `skeleton-loader-list` and `skeleton-loader-tree`), with
  `services/sbom-scan-details.ts` and its test, which only its components use;
- `scan-report-drawer` and its `app-details`, but not its `report-list`;
- `component-details` (all but `skeleton-loader`) and `component-insights`;
- `component-inventory`, whose type `SbomComponentInventoryQueryParam` is all the inventory route
  still exports for it;
- `component-status` and `app-logo`, which only the inventory and the components above draw, so not
  before those;
- `reachability-status` and `reachability-pill`, which only the scan details, the component details
  and the insights above draw, so not before those;
- `upselling`, but not the `components/upselling-module/` it is drawn with: other modules' upsellings
  use it, and the placeholder of this one its variables.

`utils/sbom-remediation.ts`, which only `component-details` imports, goes with them. What is kept is
drawn by the privacy module's list, a file's report drawer, or the mounts' own placeholders.

## Removing the embed after the migration

When irene no longer serves `/dashboard/sbom`, the embed comes out in this order.
Step 1 first, so nothing is loading the bundle while the rest is deleted.

### 1. Ember stops mounting React

Delete, in `apps/irene/app/`:

- `components/sbom/embed-skeleton/` — the placeholders the host keeps up
- `<ReactComponent @name='Sbom'>` from `templates/authenticated/dashboard/sbom/apps.hbs`,
  `component-inventory.hbs`, `app-scans.hbs`, `scan-details.hbs`, `component-details.hbs` and
  `component-insights.hbs`, and `<ReactComponent @name='SbomUpselling'>` from
  `templates/authenticated/dashboard/sbom.hbs`, then the module's Ember
  routes, controllers and templates: `sbom.{ts,hbs}` and everything under
  `routes|controllers|templates/authenticated/dashboard/sbom/`

An embedded screen is deliberately **not** in `REACT_OWNED_PATHS`, because the address
is still Ember's. Taking the embed out is what makes React own it, so this is the step
that adds `/dashboard/sbom` to `packages/ember-bridge/src/migrated-routes.ts`. The gate is then this
app's own, in `routes/_authenticated/dashboard/sbom.tsx`, and nothing sends `FEATURE_REQUEST_EVENT`
until this app has analytics.

The host-wide mounting layer (`utils/react-embed.ts`, `modifiers/react-component.ts`,
`components/react-component/`) stays until the **last** embedded module goes.

### 2. Unregister the screen

In `../index.ts`, drop the `Sbom` and `SbomUpselling` entries from `EMBEDDABLE_PAGES`.

### 3. Delete this folder

Every file in it, and `../sbom-upselling.tsx` with its test. Nothing else in `apps/dashboard/src`
imports them.

### What goes when irene's routes go

The hand-over to irene stays while irene owns the routes and the trail, although every page is
React's. Without those routes, moving between pages can be the router's own push again:

- `host-crossing.ts` and its `beforeLoad` calls go, with `in-place-moves.ts`, `mount-path.ts`,
  `use-host-mount.ts`, `screen-addresses.ts`, `insights-step.ts`, `inventory-step.ts`,
  `list-step.ts`, `use-stepped-away.ts` and `tests/sbom-embed-host.tsx`, as does the placeholder
  `components/*` page. "All Components", "Component Search", the "SCA" step and "Past SCA Analyses"
  then need the view from somewhere else.
- irene's apps, inventory, app-scans, scan details, component details and insights routes, controllers,
  templates, the keyed mounts, `utils/sbom-scan-details-view.ts`, `utils/sbom-insights-vuln.ts`,
  `utils/sbom-inventory-view.ts`, `utils/sbom-list-view.ts`, `utils/sbom-trail-route.ts` and the trail service's
  `recordStepAddresses` and `recordedStepSearch` go. `services/sbom-inventory.ts` stays for the
  notifications, reduced to opening the address. What the host has to keep of
  the trail and the page titles then comes from the React pages.

### 4. Unwind what the embed forced on the feature

- `features/sbom/contexts/navigation-context.ts` exists because two hosts answer
  links differently. With one host, pages can call the router directly and the
  context, `hooks/use-router-sbom-navigation.ts` and `utils/paths.ts` go.
- `SbomAppsPage`'s `params` and `onParamsChange` are props so that two hosts can
  supply them differently; one host means the page can read the router itself, and
  `route-screens.tsx` folds into its route file.
- `onRequested` on `SbomUpsellingPage` and `SbomRequestFooter` is there for the host's analytics
  alone. Nothing passes it once `../sbom-upselling.tsx` is gone, so it goes too, unless this app
  sends `FEATURE_REQUEST_EVENT` itself by then.

### 5. Verify

```sh
grep -rnE "@name='Sbom(Upselling)?'" apps/irene
pnpm --filter @irene/dashboard test
pnpm --filter @irene/dashboard type-check
```
