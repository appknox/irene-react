---
name: update-vendored-irene
description: Bring the vendored Ember app under apps/irene up to a newer irene release, keeping the embed and session plumbing this repo adds to it. Use when asked to pull the latest irene changes, update the vendored irene, or when apps/irene lags the irene repo.
---

# Update the vendored irene

`apps/irene` is a plain copy of the irene repository at a release, tracked in
this repo. It is not a submodule and has no `.git` of its own, so an update is a
file sync followed by re-applying what this repo adds to it.

**Ten files are this repo's and must survive the sync.** Seven more are
upstream's with a local change in each. Everything else is upstream's and is
replaced wholesale.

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

```
for f in app/authenticators/base.ts app/routes/application.ts ember-cli-build.js \
         .eslintignore .stylelintignore app/models/sbom-component.ts \
         app/components/sbom/component-details/vulnerabilities/detail-wrapper/reachability/index.ts \
         tests/integration/components/cyod/device-table-test.js; do
  git -C ../irene show "<current-tag>:$f" | diff - "apps/irene/$f" > "/tmp/irene-$(basename $f).patch"
done
```

A diff that is empty means the change left upstream — drop that row from the
table above in the same commit.

## 3. Sync the tree

```
git -C ../irene archive <new-tag> | tar -x -C apps/irene
```

`tar` writes only what the archive holds, so the ten local files are untouched
and the seven patched files are reset to upstream.

## 4. Re-apply the local changes

Re-apply each saved patch to its file. Read the result rather than trusting the
patch: upstream may have moved the code it hooks into.

```
git -C ../irene show "<new-tag>:app/authenticators/base.ts" | diff - apps/irene/app/authenticators/base.ts
```

Each of the seven must show its change and nothing else.

## 5. Check what the sync brought

```
git status --porcelain apps/irene | head -40
git diff --stat apps/irene | tail -5
```

A deleted upstream file is not removed by `tar` — delete any file the new tag no
longer holds. An untracked file that is neither upstream's nor one of the ten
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
