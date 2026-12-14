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

### 1. Register the page

In `apps/dashboard/src/embed/pages/index.ts`, add it to `EMBEDDABLE_PAGES`. The
registry is empty on `develop`, so a branch registers its own screen and no
other:

```ts
Organization: lazy(async () => ({
  default: (await import('./organization')).Organization,
})),
```

A screen that needs its own router for tabs gets a file of its own in that
directory and is registered from there.

### 2. Mount it in the Ember template

In `apps/irene/app/templates/...`, replace the Ember component with the mount,
keeping the Ember loading UI as the placeholder:

```hbs
<ReactComponent @name='Organization'>
  <SomeNamespace::LoadingUi data-test-placeholder />
</ReactComponent>
```

The screen has no router here, so anything the URL would carry is passed as
props and anything that changes the URL is handed back as a callback. Ember
owns the address and performs the transition:

```hbs
<ReactComponent @name='Organization' @props={{this.props}}>
```

```ts
get props() {
  return { params: this.params, onParamsChange: this.changeParams, openMember: this.openMember };
}
```

Hold the query params in the component rather than reading them back off the
address: the route reads them once in its model hook, and writing them is what
keeps the URL shareable, not what tells the screen to redraw.

Leave the route's own `{{page-title}}` alone unless the React screen switches
panes without the Ember route changing — then the screen names the browser tab
itself and the Ember template's title is removed.

### 3. Strip the route's data loading

Delete what the Ember route loaded for the screen it no longer renders. Leave
the rest of the route alone.

### 4. Build and verify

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
