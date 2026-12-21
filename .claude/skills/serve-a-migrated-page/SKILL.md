---
name: serve-a-migrated-page
description: Put a migrated screen in front of users, either as a React route the server answers or as a React page embedded in irene's own Ember route. Use when a migration is finished and the page still shows the Ember screen, or when asked how a branch turns its page on.
---

# Serve a migrated page

The Ember app is the default: it still holds every screen, so a path nobody
listed reaches the app that can render it. A migration branch turns its own page
on, and nothing else, by adding it to the list —
`REACT_OWNED_PATHS` in `packages/ember-bridge/src/migrated-routes.ts`. That one list is
read by the dev proxy, by the handover this app performs at navigation, and by
the script that bakes it into the deployed image, so a page cannot be claimed by
one and missed by another.

Pick the way the page is served first. They are not variations of one change.

| The page is                                                 | Ember serves the document | In the list      | Go to  |
| ----------------------------------------------------------- | ------------------------- | ---------------- | ------ |
| A React route on its own URL                                | No                        | Add the path     | Case A |
| A React pane inside an Ember route (tabs, chrome, sidebars) | Yes                       | **Leave it out** | Case B |

Choose Case B while the URL still belongs to an Ember screen that owns chrome
the migration has not taken over — a tab bar, a breadcrumb trail, a wrapper.
Choose Case A once nothing Ember renders on that URL.

---

## Case A — the React server answers the URL

### 1. Add the path

In `REACT_OWNED_PATHS`, add what this app now answers. An entry is either a
route or a branch, and the two are spelled apart:

| Entry                   | Claims                                        |
| ----------------------- | --------------------------------------------- |
| `/dashboard/settings`   | that route, and nothing under it              |
| `/dashboard/settings/*` | everything under it, and not the route itself |

Take a whole branch by listing both:

```ts
export const REACT_OWNED_PATHS: readonly string[] = [
  '/dashboard/settings',
  '/dashboard/settings/*',
];
```

Take one tab and leave the rest with Ember by listing it alone:

```ts
export const REACT_OWNED_PATHS: readonly string[] = ['/dashboard/settings/users'];
```

A path Ember spells differently is listed in `EMBER_PATH_BY_REACT_PATH`, beside
it, by its React spelling. That map is only read on the way out, for a path this
app has a route for but has not taken over.

### 2. Check the route exists

`apps/dashboard/src/routes/` must hold a route for the path that renders the
screen rather than `RouteShell`.

A route that only redirects somewhere calls `redirectToPage`, never `redirect`
directly. The root guard hands a path to Ember, but it does not run again for an
internal redirect thrown inside the navigation it already guarded, so a bare
`redirect({ to })` renders the React page at a URL the list still owns.

### 3. Verify

```
pnpm --filter @irene/ember-bridge test
pnpm --filter @irene/dashboard test
```

`findEmberPath('<the path>')` must return `undefined`, and a sibling that is
still Ember's must still return its own path. Add a case to
`packages/ember-bridge/src/match.test.ts` for both.

---

## Case B — a React pane inside an Ember route

The URL stays Ember's, so **the path stays out of the list**. Adding it here
serves the React route instead and the Ember chrome disappears.

### 1. Declare the screen

Every embedded screen is built by `createEmbeddedScreen`, in
`apps/dashboard/src/embed/pages/create-screen.tsx`. It writes the root route,
the `_authenticated` route carrying the session, the base route, the memory
history, the push-or-replace rule for the address bar and the redirect for an
address it cannot draw. A screen declares its pages and none of that.

One folder per screen, under `embed/pages/<screen>/`:

| File             | Holds                                                          |
| ---------------- | -------------------------------------------------------------- |
| `index.tsx`      | the `createEmbeddedScreen` call, and nothing else              |
| `pages.tsx`      | the router-aware components, where any page reads the router   |
| `index.test.tsx` | the screen's routing, through `hostIsAt` + `render`            |
| `README.md`      | where it renders, what it owes irene, how the embed comes down |

```ts
export const Organization = createEmbeddedScreen({
  basePath: '/dashboard/organization',
  defaultPath: '/dashboard/organization/users',
  layout: OrganizationLayout,
  pages: [
    { path: 'users', component: OrganizationUsers },
    { path: 'teams', component: OrganizationTeams },
  ],
});
```

Leave `pages.tsx` out where no page reads the router. A file of one-line
pass-throughs is indirection, not convention.

Pick `hostRouteOf` by how irene serves the screen. Left out, the whole screen
counts as one host route, so its pages replace the address and Back leaves the
screen — right for tabs. Where irene serves each page from a route of its own,
pass `hostRouteOf: (pathname) => pathname`, so crossing between them pushes.

A base path with no pane of its own is a page with `beforeLoad` and no
`component`, throwing `redirect({ to: DEFAULT, replace: true })`.

Give a page `staticData.pageTitle` only where the screen switches panes without
the Ember route changing. Otherwise the host's `{{page-title}}` names the tab.

### 2. Register it

In `apps/dashboard/src/embed/pages/index.ts`, add it to `EMBEDDABLE_PAGES`. The
registry is empty on `develop`, so a branch registers its own screen and no
other:

```ts
Organization: lazy(async () => ({
  default: (await import('./organization')).Organization,
})),
```

**Register nothing in `PAGE_SKELETONS`.** The host puts its placeholder up when
its own route is entered, long before this bundle is fetched, and holds it until
the screen reports content. A second placeholder beside it is two loaders on
screen at once. `PAGE_SKELETONS` is for a host that draws no wait of its own,
and irene's `react-component` modifier always does.

### 3. Mount it in the Ember template

In `apps/irene/app/templates/...`, replace the Ember component with the mount,
keeping the Ember loading UI as the placeholder:

```hbs
<ReactComponent @name='Organization'>
  <SomeNamespace::LoadingUi data-test-placeholder />
</ReactComponent>
```

The screen reads its own address through its own router, so the host passes it
nothing. Props are for what the host knows and the address does not.

The modifier hands the screen `onNavigate`, and `EmbeddedScreen` calls it only
when the open page crosses into another of the host's routes. Ember then
transitions, so its own routing, titles and breadcrumbs follow the reader.

Leave the route's own `{{page-title}}` alone unless the screen names the tab
itself through `staticData.pageTitle`.

### 4. Strip the route's data loading

Delete what the Ember route loaded for the screen it no longer renders. Leave
the rest of the route alone.

### 5. Build and verify

```
pnpm build:embed
pnpm --filter @irene/dashboard test
```

The embed stylesheet is staged under `apps/irene/public/assets/embed/` with a
name that does not change, so hard-reload irene when checking by hand.

---

## Both cases

- Edit the list on the migration branch, never on `develop`. `develop` keeps
  the setup and serves every URL from Ember: an empty list, no page
  registered, no `<ReactComponent>` in a template.
- **The embed setup is `develop`'s, and a migration branch does not change it.**
  `mount-component.ts`, `create-screen.tsx`, `embedded-screen.tsx`,
  `screen-wait.ts`, `page-skeleton.tsx`, `providers.tsx`, `runtime.ts`,
  `ready-signal.tsx` and their tests are shared by every screen. A branch that
  edits one is adding behaviour to every other branch's screen, and the next
  rebase decides which version survives. What a branch owns is its own
  `embed/pages/<screen>/` folder and its two entries in `EMBEDDABLE_PAGES`.
- A screen that cannot be expressed through `createEmbeddedScreen` is a change
  to the setup, so it belongs on `develop` as its own change, reviewed on its
  own, before the migration branch uses it. Do not fork the setup on a branch
  and do not hand-roll a router beside it.
- Check the diff before pushing: `git diff develop --stat -- apps/dashboard/src/embed/`
  should name the screen's own folder and `pages/index.ts`, and nothing else.
- One page per branch. A path you did not migrate stays out of the list.
- The embed tests stand in their own page for the registry, so they pass whatever
  a branch has registered. Registering a screen does not mean updating them.
- An embedded screen opens its own socket: `EmbedWebsocketProvider` in
  `apps/dashboard/src/embed/` holds the connection for as long as a screen is
  mounted, so `useWebsocketSignal` and `useWebsocketRecord` work there with no
  wiring from the host. The host's own connection is separate and neither
  forwards to the other.
- A record the server names rather than sends — an `object` event — reaches a
  screen only if its type is in `API_RECORD_TYPES`, mapped in
  `_RECORD_TYPE_BY_OBJECT_TYPE`, and the service tags the response with
  `tagRecordForCaching`. Without all three the event is dropped and the screen
  sits on what it last read.
- The screens that only redirect — `/`, `/dashboard`, `/partner`, `/security` —
  are the Ember app's until the list says otherwise, and reach it through
  `redirectToPage`. Point a redirect at a React route only once that path is in
  the list.
