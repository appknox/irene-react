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

### SBOM work built here

The SBOM pages and the vulnerability alert are changed in this repo, not in
irene. The files under "changed" are reset by the sync, so save and re-apply
them in steps 2 and 4 like the table above; a sync leaves the "added" ones alone.

<details><summary>41 changed, 8 added</summary>

Changed:

```
app/components/notifications-page/messages/nf-sbom-vuln-update/context.ts
app/components/notifications-page/messages/nf-sbom-vuln-update/index.hbs
app/components/notifications-page/messages/nf-sbom-vuln-update/index.ts
app/components/sbom/app-list/index.ts
app/components/sbom/app-scan/list/index.ts
app/components/sbom/component-details/index.ts
app/components/sbom/component-details/overview/index.ts
app/components/sbom/component-details/summary/reachability/index.ts
app/components/sbom/component-details/vulnerabilities/detail-wrapper/index.hbs
app/components/sbom/component-details/vulnerabilities/detail-wrapper/remediation/index.hbs
app/components/sbom/component-details/vulnerabilities/detail-wrapper/remediation/index.ts
app/components/sbom/component-insights/vulnerabilities/index.ts
app/components/sbom/component-status/index.ts
app/components/sbom/scan-details/component-list/index.hbs
app/components/sbom/scan-details/component-list/index.ts
app/components/sbom/scan-details/component-list/reachability-counts/index.ts
app/components/sbom/scan-details/component-list/reachability/index.hbs
app/components/sbom/scan-details/component-tree/index.hbs
app/components/sbom/scan-details/component-tree/index.ts
app/components/sbom/scan-details/index.ts
app/models/sbom-file.ts
app/models/sbom-vulnerability.ts
app/utils/sbom-reachability.ts
tests/acceptance/sbom-test.js
tests/integration/components/notifications-page/messages/nf-sbom-vuln-update-test.js
tests/integration/components/sbom/component-details/index-test.js
tests/integration/components/sbom/component-details/summary/reachability-test.js
tests/integration/components/sbom/component-details/vulnerabilities/detail-wrapper/index-test.js
tests/integration/components/sbom/component-details/vulnerabilities/detail-wrapper/remediation-test.js
tests/integration/components/sbom/scan-details/component-list-test.js
tests/integration/components/sbom/scan-details/component-list/reachability-counts-test.js
tests/integration/components/sbom/scan-details/component-list/reachability-test.js
tests/integration/components/sbom/scan-details/component-tree-test.js
tests/integration/components/sbom/scan-details/index-test.js
tests/integration/components/sbom/scan-status-test.js
tests/unit/models/sbom-file-test.js
tests/unit/models/sbom-vulnerability-test.js
tests/unit/utils/sbom-reachability-test.js
translations/en.json
translations/ja.json
types/ak-svg.d.ts
```

Added:

```
app/components/ak-svg/no-reachability-findings.hbs
app/utils/bom-ref.ts
app/utils/sbom-advisory-links.ts
app/utils/sbom-scan-landing-query.ts
app/utils/sbom-version.ts
tests/unit/utils/bom-ref-test.js
tests/unit/utils/sbom-advisory-links-test.js
tests/unit/utils/sbom-version-test.js
```

</details>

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
