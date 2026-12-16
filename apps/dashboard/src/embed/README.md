# Embedding a screen in the Ember host

This is the layer that renders a React screen inside one of irene's own routes.
It is finished. A migration declares its screen and registers it; it should not
need to change anything in this directory.

If you find yourself editing a file listed under [Frozen](#frozen) to land a
migration, that is a gap in this layer — raise it rather than patching around
it, because the next migration will hit the same thing.

## Two bridges, which are not the same thing

|                      | What it decides                                                       | Where                                                                                 |
| -------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **URL ownership**    | Whether a whole address is served by React or by Ember                | `packages/ember-bridge` — `migrated-routes.ts`, `match.ts`, `proxy.ts`, `handover.ts` |
| **In-page mounting** | How a React screen draws inside an Ember route that keeps the address | this directory, plus `ember-bridge/host-navigation.ts`                                |

A screen mounted inside an Ember route does **not** go in `REACT_OWNED_PATHS`.
The address stays Ember's; listing it there would serve a second copy without
the host's chrome.

## Rendering stages

Eight stages, in order. The host keeps one placeholder up across all of them,
which is the point of the design — each app drawing its own would show two
loaders in sequence.

1. **Host route entered.** `<ReactComponent @name='…'>` renders, and its block
   is the placeholder. Nothing of React's exists yet.
2. **Bundle fetched.** The `react-component` modifier calls `loadReactEmbed()`,
   which loads `/assets/embed/embed.js` once per page load. A second screen on
   the same page finds it already there.
3. **Mounted.** `mountIreneComponent(element, options)` records the host's
   configuration, links the stylesheet, keeps the host's navigation callback,
   and notes whether the host is drawing the wait (`setHostDrawsTheWait`).
4. **Providers.** `EmbedProviders` — translations, normalization, the shared
   query client, the toaster. The query client is a module singleton, so two
   screens on one page share a cache.
5. **Suspense.** The fallback is the page's own skeleton if it registered one,
   the generic `PageSkeleton` if the host passed no `onReady`, and otherwise
   nothing — because `onReady` means the host still has its placeholder up.
6. **Context.** `ScreenContext` suspends until the organization and the
   deployment's configuration are read. Which sections of a screen exist turns
   on who the account is, so drawing before that is known draws half a screen.
   Everything else follows in the background.
7. **Routing.** `EmbeddedScreen` builds a memory-history router and holds the
   wait open (`holdScreen`) until it has resolved its first address.
8. **Ready.** `ReadySignal` reports one frame after paint, marks the host's
   placeholder down, and the host removes its block. From here the screen draws
   its own waits — `hostDrawsTheWait()` returns `false`.

### Waits after the first

Stage 8 is once per mount. A page opened afterwards has nothing of the host's
over it and must draw its own skeleton. `hostDrawsTheWait()` already accounts
for this; a page that returns `null` when it is pending will show a blank
screen. Use it as the condition, not as a constant:

```tsx
if (account.isPending) {
  return hostDrawsTheWait() ? null : <ScreenSkeleton />;
}
```

## The host contract

`mountIreneComponent` takes:

| Option       | Meaning                                                                        |
| ------------ | ------------------------------------------------------------------------------ |
| `name`       | Which screen, by its key in `EMBEDDABLE_PAGES`                                 |
| `props`      | Passed through to the screen; `update(props)` re-renders without remounting    |
| `config`     | irene's resolved runtime config, read through `@irene/config`                  |
| `version`    | The host's build, so a new one is not served the last one's stylesheet         |
| `onReady`    | Present means the host is drawing the wait. Called once the screen has content |
| `onNavigate` | Asks the host to transition — for a link **out** of the screen                 |

### Configuration

The host passes every string key of irene's resolved `processENV`. The React
side never reads it directly: `vite.embed.config.ts` maps it onto
`__BUILD_CONFIG__`, and code reads it through `@irene/config`. A migration that
needs a new irene env key adds it to `CONFIG_KEYS` in `packages/config` — which
`parity.test.ts` guards — and touches nothing here.

### `onNavigate` is for leaving, not for moving around

A screen may span several of the host's routes — a list and the page about one
of its rows, say. Moving between those is the screen's own business: it draws
the page and writes the address, pushing when it crosses one of the host's route
boundaries so Back returns to the list. Handing that back to the host would make
it swap templates and mount the screen again from nothing.

### Scroll position between pages

irene's pages scroll inside `#ak-dashboard-main-scroll-container`, not the
window, and its routes take that element to the top on entering
(`ScrollToTop`). A screen moving between its own pages does not enter a host
route, so `EmbeddedScreen` does the same: its router names that element in
`scrollToTopSelectors` whenever the pathname changes
(`utils/page-scroll-reset.ts`). A change of search alone — a filter, a page of
results — leaves it where it is. Back and Forward open the page through a new
navigation of the screen's memory history, so they reset it too, as irene does.

`onNavigate` is for an address this screen has no route for at all — a link to a
page still on Ember. `openThroughHost` in `ember-bridge/host-navigation.ts` is
the click handler for it; it keeps the anchor real, so a modifier-click still
opens a tab.

### A page that fails

A guard or loader that throws draws this app's `RouteError` card, set as the
screen router's `defaultErrorComponent`, rather than the router's untranslated
default. The card leaves out sign-out: irene's own bar offers it, and this
app's would end only its half of the session.

## Declaring a screen

`createEmbeddedScreen` is the whole of it. No route trees, no session wiring, no
address bookkeeping:

```tsx
export const Widgets = createEmbeddedScreen({
  basePath: '/dashboard/widgets',
  defaultPath: '/dashboard/widgets/list',
  layout: WidgetsLayout,

  /* Branches under the base that are a screen of their own. */
  handedOverPaths: ['/dashboard/widgets/settings'],

  pages: [
    { path: 'list', component: WidgetListPage, staticData: { pageTitle: () => akMT('widgets') } },
    { path: 'archive', component: WidgetArchivePage },
  ],

  /* A page the host puts outside the screen's frame names its address in full. */
  extraRoutes: (signedIn) => [
    createRoute({
      getParentRoute: () => signedIn,
      path: '/dashboard/widgets/list/$widgetId',
      component: WidgetPage,
    }),
  ],
});
```

Then register it in `pages/index.ts`:

```ts
export const EMBEDDABLE_PAGES = {
  Widgets: lazy(async () => ({ default: (await import('./widgets')).Widgets })),
} satisfies Record<string, EmbeddablePage>;
```

`hostRouteOf` is optional and only decides push versus replace. Left out, the
whole screen counts as one host route, so every move between its pages replaces
the address and Back leaves the screen — right for tabs. Give it only when the
host serves some of the screen's pages from a route of its own. Only a move the
screen's router pushed can push: a redirect, or a page sending a failed load
elsewhere with `replace: true`, replaces the address whatever host route it
lands in, and so does the page the screen first settles on, so Back never
returns to an address that only redirects again.

## What a migration adds

Three places, all additive:

1. A file in `pages/` declaring the screen.
2. Its entry in `EMBEDDABLE_PAGES`, and a skeleton in `PAGE_SKELETONS` if the
   screen draws its own frame.
3. On the Ember side: a template with `<ReactComponent @name='…'>` and a block
   placeholder. Drop the route's `model()` hook if nothing reads it — it blocks
   the transition on a fetch React will make again.

## Frozen

Do not edit these to land a migration:

- `mount-component.ts`, `providers.tsx`, `runtime.ts`, `index.ts`
- `screen-wait.ts`, `ready-signal.tsx`, `screen-context.tsx`
- `pages/embedded-screen.tsx`, `pages/create-screen.tsx`
- `ember-bridge/host-navigation.ts`
- `styles/portals.css` — the one exception, and it fails loudly rather than
  silently. `portal-markers.test.ts` reads every component that portals and
  checks the stylesheet lifts one of its `data-slot` values, so a new portalling
  component in `packages/ui` breaks that test the moment it lands. The fix is a
  one-line addition to the selector list, and it belongs to whoever adds the
  component, not to the migration that first renders it. A missing entry is
  invisible in the standalone app and only shows inside the host, which is why
  the test exists.
- irene's `react-component` modifier and `utils/react-embed.ts`
