---
name: update-vendored-irene
description: Bring the vendored Ember app under apps/irene up to a newer irene release, keeping the embed and session plumbing this repo adds to it. Use when asked to pull the latest irene changes, update the vendored irene, or when apps/irene lags the irene repo.
---

# Update the vendored irene

`apps/irene` is a plain copy of the irene repository at a release, tracked in
this repo. It is not a submodule and has no `.git` of its own, so an update is a
file sync followed by re-applying what this repo adds to it.

**Thirty-four files are this repo's and must survive the sync.** Twenty-two more are
upstream's with a local change in each. Everything else is upstream's and is
replaced wholesale.

| This repo's own files                                                         | What they do                                 |
| ----------------------------------------------------------------------------- | -------------------------------------------- |
| `app/components/react-component/index.hbs`                                    | The mount point a template renders           |
| `app/components/react-component/index.ts`                                     | "                                            |
| `app/modifiers/react-component.ts`                                            | Mounts a React page on the element           |
| `app/utils/load-embed-script.ts`                                              | Loads a script from /assets/embed            |
| `tests/unit/utils/load-embed-script-test.js`                                  | Covers it                                    |
| `app/utils/react-embed.ts`                                                    | Finds the embed bundle through it            |
| `app/utils/react-session.ts`                                                  | Keeps one session across both apps           |
| `tests/unit/utils/react-session-test.js`                                      | Covers it                                    |
| `app/utils/react-handover.ts`                                                 | Hands a migrated URL to React                |
| `tests/unit/utils/react-handover-test.js`                                     | Covers it                                    |
| `tests/integration/components/sbom/scan-report-drawer/report-types-test.js`   | Covers which report backs each row           |
| `app/components/sbom/scan-details/cbom-skeleton/index.hbs`                    | Holds the CBOM tab's place until it loads    |
| `app/components/sbom/scan-details/cbom-skeleton/index.scss`                   | "                                            |
| `app/components/sbom/scan-details/cbom-skeleton/index.ts`                     | "                                            |
| `app/components/sbom/scan-details/cbom/index.hbs`                             | Mounts the React screen `SbomCbom`           |
| `app/components/sbom/scan-details/cbom/index.ts`                              | Keeps the list's page and filters in the URL |
| `app/utils/cbom-list-params.ts`                                               | Names them as query params                   |
| `tests/unit/utils/cbom-list-params-test.js`                                   | Covers it                                    |
| `app/routes/authenticated/dashboard/sbom/crypto-asset-details.ts`             | The page of one crypto asset                 |
| `app/controllers/authenticated/dashboard/sbom/crypto-asset-details.ts`        | Its breadcrumbs and its `tab` param          |
| `app/templates/authenticated/dashboard/sbom/crypto-asset-details.hbs`         | Its title and what is on it                  |
| `app/templates/authenticated/dashboard/sbom/crypto-asset-details-loading.hbs` | Shown until its app is read                  |
| `app/components/sbom/crypto-asset-details/index.hbs`                          | Mounts the React screen `SbomCryptoAsset`    |
| `app/components/sbom/crypto-asset-details/index.ts`                           | "                                            |
| `app/components/sbom/crypto-asset-details/skeleton/index.hbs`                 | Holds its place until it loads               |
| `app/components/sbom/crypto-asset-details/skeleton/index.scss`                | "                                            |
| `app/components/sbom/crypto-asset-details/skeleton/index.ts`                  | "                                            |
| `tests/acceptance/sbom-crypto-asset-details-test.js`                          | Covers the page                              |
| `tests/integration/components/sbom/crypto-asset-details-test.js`              | Covers what it hands to React                |
| `tests/helpers/cbom-scan-utils.js`                                            | Serves a scan with a CBOM to both tests      |
| `tests/integration/modifiers/react-component-test.js`                         | Covers the mounting modifier                 |
| `tests/integration/components/sbom/scan-details/cbom-tab-test.js`             | Covers the CBOM tab                          |
| `tests/acceptance/sbom-cbom-tab-test.js`                                      | Covers its place in the URL                  |
| `tests/helpers/react-embed-utils.js`                                          | Stands in for the embed bundle in tests      |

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
| `app/components/sbom/scan-report-drawer/report-list/index.ts`                                | Picks the SBOM report by `reportType === 'sbom'`, and adds the CBOM report rows   |
| `app/models/sbom-report.ts`                                                                  | Adds `cbom` to the report types                                                   |
| `app/models/organization.ts`                                                                 | Adds `cbom` to the features                                                       |
| `app/adapters/sbom-file.ts`                                                                  | Adds `getCbomSummary`                                                             |
| `tests/unit/adapters/sbom-file-test.js`                                                      | Covers it                                                                         |
| `app/router.ts`                                                                              | Adds the route `sbom.crypto-asset-details`                                        |
| `app/routes/authenticated/dashboard/sbom/scan-details.ts`                                    | Adds `bom` and the `crypto_*` query params                                        |
| `app/controllers/authenticated/dashboard/sbom/scan-details.ts`                               | Adds `bom` and the `crypto_*` query params                                        |
| `app/templates/authenticated/dashboard/sbom/scan-details.hbs`                                | Hands `bom`, `is_ai_component` and `crypto_*` to the component                    |
| `app/components/sbom/scan-details/index.ts`                                                  | Adds the CBOM tab, and follows `bom` in the URL                                   |
| `app/components/sbom/scan-details/index.hbs`                                                 | Adds the CBOM tab, which draws `Sbom::ScanDetails::Cbom`                          |
| `app/components/sbom/scan-details/index.scss`                                                | Styles the tab's NEW badge                                                        |
| `translations/en.json`                                                                       | Adds the CBOM labels (`sbomModule.cbom*` and `cryptoAssetDetails`)                |
| `translations/ja.json`                                                                       | "                                                                                 |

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
         tests/integration/components/cyod/device-table-test.js \
         app/components/sbom/scan-report-drawer/report-list/index.ts \
         app/models/sbom-report.ts \
         app/models/organization.ts \
         app/adapters/sbom-file.ts \
         tests/unit/adapters/sbom-file-test.js \
         app/router.ts \
         app/routes/authenticated/dashboard/sbom/scan-details.ts \
         app/controllers/authenticated/dashboard/sbom/scan-details.ts \
         app/templates/authenticated/dashboard/sbom/scan-details.hbs \
         app/components/sbom/scan-details/index.ts \
         app/components/sbom/scan-details/index.hbs \
         app/components/sbom/scan-details/index.scss \
         translations/en.json \
         translations/ja.json; do
  git -C ../irene show "<current-tag>:$f" | diff - "apps/irene/$f" > "/tmp/irene-${f//\//-}.patch"
done
```

A diff that is empty means the change left upstream — drop that row from the
table above in the same commit.

## 3. Sync the tree

```
git -C ../irene archive <new-tag> | tar -x -C apps/irene
```

`tar` writes only what the archive holds, so the thirty-four local files are untouched
and the twenty-two patched files are reset to upstream.

## 4. Re-apply the local changes

Re-apply each saved patch to its file. Read the result rather than trusting the
patch: upstream may have moved the code it hooks into.

```
git -C ../irene show "<new-tag>:app/authenticators/base.ts" | diff - apps/irene/app/authenticators/base.ts
```

Each of the twenty-two must show its change and nothing else.

## 5. Check what the sync brought

```
git status --porcelain apps/irene | head -40
git diff --stat apps/irene | tail -5
```

A deleted upstream file is not removed by `tar` — delete any file the new tag no
longer holds. An untracked file that is neither upstream's nor one of the thirty-four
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
