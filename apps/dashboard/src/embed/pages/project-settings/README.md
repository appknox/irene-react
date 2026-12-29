# Project settings

Ported from irene at `68354d1dfd1eb362f5706405736db90253a8f359` (25.16.1), the
commit `apps/irene` is vendored at. Read this tree's backlog with:

```
git -C ../irene log 68354d1d..develop -- app/components/project-settings app/components/analysis-risk app/components/api-filter app/components/ds-automation app/controllers/authenticated/dashboard/project/settings
```

Rendered inside six of irene's routes, each of which renders
`ProjectSettings::ReactSettings`: `...settings.index`, `...settings.analysis`,
`...settings.integrations`, `...settings.dast-automation`,
`...settings.dast-automation-scenario` and
`...settings.dast-automation-scenario-v2`. The address stays Ember's, so neither
`/dashboard/project/:projectId/settings` nor either scenario path is in
`REACT_OWNED_PATHS`.

The two scenario templates pass `@isScenarioPage={{true}}`, which holds back the
tab strip and project card in irene's placeholder. Those screens draw neither,
so without it the placeholder flashes a page the embed does not become.

## Which tabs are drawn here

All four. `DRAWN_PROJECT_SETTINGS_TABS` lists general, analysis, integrations
and dast-automation, and a tab outside it would render as an anchor handed to
the host through `openThroughHost`. Nothing is outside it now, so the mechanism
is unused but kept: it is what a new tab would arrive through. Each tab is one
of the host's routes, which is why `hostRouteOf` makes every address its own:
moving to a tab pushes rather than replaces, and Back returns to where the
screen was opened from.

The two DAST scenario screens are pages of this same embed rather than a second
one, because they share the breadcrumb trail and the host component. Their
router params are `$id`, not `$scenarioId`: an embed route reads params through
`useParams({ strict: false })`, which types only the names the app's generated
route tree already carries.

Moving between two tabs this screen draws never transitions the host, so the
host's `{{page-title}}` stays on whichever tab the screen opened at. Neither
page declares a `pageTitle` of its own: `EmbeddedScreen` appends one to the
host's title, which would read the tab's name twice. The title is right on load
and on reload; the gap is listed in `DESIGN-DECISIONS.md`.

## The override drawer is shared

`components/analysis-risk/` holds the severity tag, the severity name and the
override drawer. They sit outside `features/` because the file analysis screen
draws the same three, and neither screen owns them. The
drawer takes a `RiskOverrideModel`, so the caller supplies what it shows and
what it calls. Only the panels a vulnerability preference reaches are built:
the pending-request banner, the approval view and the rejection confirmation
land with the file analysis screen.

## The trail

Both apps read and write one `lastBreadcrumbsState` record, so the step this
screen declares names the host's own route — `authenticated.dashboard.project.settings.index`
— and lists the siblings irene's controller lists. `registerCrumbs` adds the
listing's address to that record's steps, which carry a route name and nothing
else, so the step above the settings is a link rather than plain text.

The title reads the project's `package_name` out of the query cache rather than
waiting on a request: the header renders before the project lands, and the trail
is drawn again when it does.

## The signing certificate block is missing

irene's general tab draws `Organization::SigningCertificate` when CYOD
registration is on, the project is iOS, and the account administers or owns the
organization. That component is already migrated on
`origin/PD-2701-build-organization-settings-page` (PR #15) as
`features/organization/pages/settings/components/signing-certificate.tsx`, so it
is not duplicated here. The block lands when that branch merges; until then an
iOS project in a CYOD organization shows one fewer section than irene does.

## Tearing the embed down

The whole VAPT module is handed over at once, and the steps are in
[../README.md](../README.md). What is this screen's own:

- Six route files replace this declaration, rendering `ProjectSettingsPage`,
  `DastScenarioPage` and `DastScenarioV2Page`, each carrying
  `staticData.pageTitle`, which the host's `{{page-title}}` sets while the
  screens are embedded. Add `scenarioId` to the route tree so the scenario
  params can be named for what they hold.
- `staticData.breadcrumb` on those routes replaces `registerCrumbDeclaration`
  and `registerCrumbAddressResolver`, which exist only to reach the trail the
  host recorded.
- `openThroughHost` in `components/settings-header.tsx`,
  `integrations/components/org-settings-link.tsx`, `integrations/index.tsx` and
  `general/components/teams-table.tsx` becomes the router's own `Link` and
  `navigate`.
- `utils/navigation.ts` keeps its paths; the host route names and
  `getSiblingRoutes` go.
