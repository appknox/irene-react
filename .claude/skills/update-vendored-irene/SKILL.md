---
name: update-vendored-irene
description: Bring the vendored Ember app under apps/irene up to a newer irene release, keeping the embed and session plumbing this repo adds to it. Use when asked to pull the latest irene changes, update the vendored irene, or when apps/irene lags the irene repo.
---

# Update the vendored irene

`apps/irene` is a plain copy of the irene repository at a release, tracked in
this repo. It is not a submodule and has no `.git` of its own, so an update is a
file sync followed by re-applying what this repo adds to it.

**The files in the first table are this repo's and must survive the sync.** The
ones in the second are upstream's with a local change in each. Both kinds are
listed again under [Migrated screens](#migrated-screens) for the pages React now
draws. Everything else is upstream's and is replaced wholesale.

| This repo's own files                        | What they do                       |
| -------------------------------------------- | ---------------------------------- |
| `app/components/react-component/index.hbs`   | The mount point a template renders |
| `app/components/react-component/index.ts`    | "                                  |
| `app/modifiers/react-component.ts`           | Mounts a React page on the element |
| `app/utils/load-embed-script.ts`             | Loads a script from /assets/embed  |
| `tests/unit/utils/load-embed-script-test.js` | Covers it                          |
| `app/utils/react-embed.ts`                   | Finds the embed bundle through it  |
| `app/utils/react-session.ts`                 | Keeps one session across both apps |
| `tests/unit/utils/react-session-test.js`     | Covers it                          |
| `app/utils/react-handover.ts`                | Hands a migrated URL to React      |
| `tests/unit/utils/react-handover-test.js`    | Covers it                          |

| Upstream file with a local change                                                            | The change                                                                        |
| -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `app/authenticators/base.ts`                                                                 | Calls `syncReactSession` on authenticate, restore and invalidate                  |
| `app/routes/application.ts`                                                                  | Calls `adoptReactSession`, reads the list, hands migrated URLs over               |
| `ember-cli-build.js`                                                                         | Excludes `assets/embed` from fingerprinting                                       |
| `.eslintignore`                                                                              | Ignores `/public/assets/embed/`, which `pnpm build:embed` writes                  |
| `.stylelintignore`                                                                           | The same                                                                          |
| `app/models/sbom-component.ts`                                                               | Reads `sbFile` through `belongsTo().value()`, which type-checks                   |
| `app/components/sbom/component-details/vulnerabilities/detail-wrapper/reachability/index.ts` | Annotates the mapped segment as `ReasoningSegmentView`                            |
| `tests/integration/components/cyod/device-table-test.js`                                     | Waits on the row with `waitFor` and `settled` rather than polling the loader away |

### Migrated screens

A page React draws inside irene leaves changes in its Ember route. **A sync that
overwrites them brings the Ember page back without an error**, since the Ember
components are still there. A migration adds its files here in the commit that
mounts the page.

SBOM (SCA), whose reasons are in `apps/dashboard/src/embed/pages/sbom/README.md`:

| This repo's own files                                                                               | What they do                                                  |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `app/components/sbom/embed-skeleton/**`                                                             | The placeholders shown until React has drawn                  |
| `app/controllers/authenticated/dashboard/sbom.ts`                                                   | Sends the feature request to analytics for the upselling page |
| `app/services/sbom-inventory.ts`                                                                    | Opens the inventory from irene's notifications                |
| `app/utils/sbom-{insights-vuln,inventory-view,list-view,scan-details-view}.ts`                      | Read what React left in the address back into the controllers |
| `app/utils/sbom-trail-route.ts`                                                                     | Records the trail's steps with their addresses                |
| `tests/helpers/{react-embed,sbom-insights-embed,sbom-inventory-embed,sbom-lists-embed}-utils.js`    | Stand in for the React bundle                                 |
| `tests/acceptance/sbom-*embed-test.js`, `tests/integration/components/sbom/embed-skeleton/**`       | Cover the mounts                                              |
| `tests/integration/components/react-component/failure-test.js`                                      | Covers the message for a screen that cannot be drawn          |
| `tests/unit/utils/sbom-*-view-test.js`, `tests/unit/services/ak-breadcrumbs-step-addresses-test.js` | Cover the utilities and the service change                    |

| Upstream files with a local change                                                                                             | The change                                                                |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| `app/templates/authenticated/dashboard/sbom.hbs` and every template under `sbom/`                                              | Mount `<ReactComponent>` in place of the Ember component, trail and title |
| `app/routes/authenticated/dashboard/sbom/**/*.ts`                                                                              | Drop what only the Ember page read; read React's view back on leaving     |
| `app/controllers/authenticated/dashboard/sbom/*.ts`, all but `component-insights.ts`                                           | Declare the query params and name the trail's steps                       |
| `app/services/ak-breadcrumbs.ts`                                                                                               | `recordStepAddresses`, `recordedStepSearch` and a crumb's `to`            |
| `app/components/notifications-page/messages/nf-sbom-{comp,vuln}-update/index.ts`                                               | Open the inventory through `sbom-inventory`                               |
| `tests/acceptance/{sbom-test,breadcrumbs/sbom-test}.js`, `tests/unit/routes/authenticated/dashboard/sbom/scan-details-test.js` | Expect the React mounts rather than Ember markup                          |

---

## 1. Find the release to move to

The irene checkout sits beside this repo at `../irene`.

```
git -C ../irene fetch
git -C ../irene log origin/master --oneline -5
grep '"version"' apps/irene/package.json
```

Sync from the newest release on `origin/master`, not from the newest tag — irene
tags lag its releases, so the version in `package.json` on `master` is ahead of
`git tag` and is the one to read. Stop and say so if the vendored copy is already
on it. Everything below that names a tag takes a commit just as well.

## 2. Record what is local

`migrated_changes` lists the upstream files the migrated screens changed, asked
of the current tag so that none is missed.

```
migrated_changes() {
  (cd apps/irene && git ls-files 'app/**sbom**' 'tests/**sbom**' app/services/ak-breadcrumbs.ts) |
    while read -r f; do
      git -C ../irene cat-file -e "<current-tag>:$f" 2>/dev/null &&
        ! git -C ../irene show "<current-tag>:$f" | cmp -s - "apps/irene/$f" &&
        echo "$f"
    done
}

for f in app/authenticators/base.ts app/routes/application.ts ember-cli-build.js \
         .eslintignore .stylelintignore app/models/sbom-component.ts \
         app/components/sbom/component-details/vulnerabilities/detail-wrapper/reachability/index.ts \
         tests/integration/components/cyod/device-table-test.js $(migrated_changes); do
  git -C ../irene show "<current-tag>:$f" | diff - "apps/irene/$f" > "/tmp/irene-$(echo "$f" | tr / _).patch"
done
```

A diff that is empty means the change left upstream — drop that row from the
table above in the same commit.

## 3. Sync the tree

```
git -C ../irene archive <new-tag> | tar -x -C apps/irene
```

`tar` writes only what the archive holds, so this repo's own files are untouched
and every patched file is reset to upstream.

## 4. Re-apply the local changes

Re-apply each saved patch to its file. Read the result rather than trusting the
patch: upstream may have moved the code it hooks into.

```
git -C ../irene show "<new-tag>:app/authenticators/base.ts" | diff - apps/irene/app/authenticators/base.ts
```

Each patched file must show its change and nothing else. For a migrated screen,
also read what the release changed in the Ember page it replaced, under
`app/components/<area>`: React has to follow it.

## 5. Check what the sync brought

```
git status --porcelain apps/irene | head -40
git diff --stat apps/irene | tail -5
```

A deleted upstream file is not removed by `tar` — delete any file the new tag no
longer holds. An untracked file that is neither upstream's nor listed above
is drift: read it before keeping it.

## 6. Verify

```
pnpm install
pnpm build:embed
pnpm --filter @irene/dashboard test
(cd apps/irene && ESLINT_USE_FLAT_CONFIG=false npx eslint .)
```

`npm run lint:js` reports every file as ignored: ESLint 8.57 walks up to the
monorepo's `eslint.config.js`, which ignores `apps/irene/**`. The env var pins it
to the vendored app's own `.eslintrc.js`. Errors in files the sync did not touch
are upstream's — compare against `../irene` before chasing one.

Then start both apps and sign in, which is what the session plumbing serves:

```
pnpm start-both
```

## 7. Commit

One commit, naming both versions:

```
MODIFY: Update the vendored irene to <new-tag>, keeping the embed and session plumbing.
```
