# SBOM (SCA) Module Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port irene's SBOM/SCA module to React: the apps list, past analyses, scan details (SBOM tree, SBOM list, AI-BOM), component details (overview, vulnerabilities), component inventory, the scan report drawer and upselling. Serve the module as one embedded screen inside irene's `/dashboard/sbom/*` routes, and as React routes in the standalone app.

**Architecture:** The feature lives in `apps/dashboard/src/features/sbom/`. Its pages take plain props (params, a change callback) and navigate through a small context, so two hosts can drive them:

- **Embedded:** `apps/dashboard/src/embed/pages/sbom/` declares one `createEmbeddedScreen` with its own router over `/dashboard/sbom`. irene mounts it from each of its five SBOM route templates. This follows the multi-page embed pattern from `origin/migration/privacy-module` (cfa324a35 / d1828bf50).
- **Standalone:** The React file routes under `routes/_authenticated/dashboard/sbom/` replace their `RouteShell`s.

The API calls form a new `sbom` service in `packages/api`. The URL is Ember's, so nothing goes in `REACT_OWNED_PATHS` (serve-a-migrated-page, Case B).

**Tech Stack:** React 19, TanStack Router + Query, Tailwind v4, zod, `@irene/ui` ak-* components, `@irene/websocket`, MSW + faker + vitest.

**Spec:** irene is the spec, vendored at `apps/irene/app/`:

- `routes|controllers|templates/authenticated/dashboard/sbom*`
- `components/sbom/**`
- `models|adapters/sbom-*`
- `services/sbom-scan-details.ts`
- tests in `apps/irene/tests/integration/components/sbom/` and `tests/acceptance/sbom-test.js`

The process rules are `.claude/skills/review-react-migration/SKILL.md`, `.claude/skills/serve-a-migrated-page/SKILL.md`, `apps/dashboard/src/embed/README.md`, `CLAUDE.md` and `README.md`.

## Global Constraints

- **Porting:** `appknox/irene` is the source of truth. Port every guard, and comment any that looks redundant. Deliberate differences go in `DESIGN-DECISIONS.md`, and scenarios go in `QA-SCENARIOS.md`.
- **Styling:**
  - Classes go inline. Use `cn()` only to merge.
  - Use tokens from `packages/ui/styles/theme.css`, never raw values.
  - Spacing takes quarter steps only (`.25`, `.5`, `.75` or whole): `gap-2.63` and `gap-0.88` generate no CSS. Round 0.88 to 1, 2.63 to 2.75, 4.38 to 4.5. The root is 14px and the scale counts 4px.
  - Portaled content (drawers, popovers, menus) carries `font-sans text-foreground`.
- **TypeScript:**
  - No `any`, `never`, `!`, `@ts-ignore`, `@ts-expect-error` or `as unknown as`.
  - Import through package paths (`@irene/ui/ak-table`, `@/features/sbom/...`).
  - `.tsx` files export components only.
  - Props are `Readonly<…>`. Use explicit `<Fragment>`. Files stay under 350 lines.
- **Translations:**
  - Every string goes through `akMT('literal.id')`, including `aria-label`, `title` and `placeholder`.
  - New keys go in both `en.json` and `ja.json`. A key ported from irene carries irene's Japanese.
- **Storage:** every key is namespaced `irene:<name>`.
- **Config:** add no new config key.
- **Tests:**
  - Use MSW scenarios with faker factories that take `overrides`, rendered with `renderAtRoute`.
  - Assert against the built objects. Query by `data-test-*`.
  - Coverage is at least 90% on all four columns.
- **Commits:** `VERB: one sentence`, with no body and no co-author trailer. Commit only when the user asks, so treat each "Commit" step as staging plus a proposed message.
- **Paths:** the Ember query-param names stay as they are, so a link works in either app:
  - `app_limit`, `app_offset`, `app_query`, `app_platform`
  - `scan_limit`, `scan_offset`
  - `component_limit`, `component_offset`, `component_query`, `component_type`, `view_type`, `is_dependency`, `is_ai_component`, `ai_artifact_class`, `ai_confidence`, `ordering`
- **Defaults** (from the Ember routes and controllers; the port must use exactly these):

| Page                  | Default page size | Other defaults                          |
| --------------------- | ----------------- | --------------------------------------- |
| Apps                  | 10                | `app_platform` -1                       |
| Past analyses         | 10                |                                         |
| Scan details          | 25                | `view_type` `tree`, `component_type` -1 |
| Component inventory   | 50                |                                         |
| Vulnerabilities       | 10                | local state, not in the URL             |
| Inventory drawer apps | 10                | local state, not in the URL             |

- The tree loads 25 roots per "view more" and 15 children per load.
- Every list offers page sizes `[10, 25, 50]`.
- Search debounces by 500 ms. Inventory search starts at 3 characters.
- **Validated search:** keys are optional rather than defaulted, as on the privacy branch, so a cleared filter is not written back into the address. Each page fills in the defaults as it reads them.

## Decisions taken in this plan

| Decision                                                                   | Why                                                                                                                                                     |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Embed (Case B), one screen for the whole module, plus standalone routes    | Memory rule for multi-page modules: one screen with its own router. A remount on every move between list and details costs the user the wait each time. |
| Feature at `features/sbom/{pages,components,queries,hooks,utils,contexts}` | Required by review-react-migration §2. The privacy branch's `features/dashboard/pages/…` placement is not copied.                                       |
| The component tree is built in the feature, not as a new `ak-tree`         | No other React screen needs a lazy, paged tree. The "view more", "go to parent" and highlight logic is SBOM-specific. Lift it if a second user appears. |
| `semver` is added to `apps/dashboard`                                      | The "outdated" chip and the latest-version "-" rule use `semver.compare` and `semver.lt`. The library matches irene exactly.                            |
| Dead Ember code is not ported                                              | `app-list/stale`, `app-scan/list/stale`, `scan-details/component-list/stale` and `component-list/version` are referenced nowhere.                       |
| `file/report-drawer/sbom-reports` stays out of scope                       | It belongs to the file page. Its `ReportList` is built reusable (Task 7) so the file-page migration can mount it.                                       |

## Ember → React map

| Ember route                                         | URL                                                                                 | React page component                  |
| --------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------- |
| `sbom.apps`                                         | `/dashboard/sbom/apps`                                                              | `SbomAppsPage`                        |
| `sbom.component-inventory`                          | `/dashboard/sbom/component-inventory`                                               | `SbomComponentInventoryPage`          |
| `sbom.app-scans`                                    | `/dashboard/sbom/apps/:p/scans`                                                     | `SbomAppScansPage`                    |
| `sbom.scan-details`                                 | `/dashboard/sbom/apps/:p/scans/:f`                                                  | `SbomScanDetailsPage`                 |
| `sbom.component-details.{overview,vulnerabilities}` | `/dashboard/sbom/apps/:p/scans/:f/components/:c/:parent/{overview,vulnerabilities}` | `SbomComponentDetailsPage` with `tab` |
| `sbom` (feature off)                                | any of the above                                                                    | `SbomUpsellingPage`                   |

## File structure

```
packages/api/src/services/sbom/{endpoints,types,service,index}.ts, service.test.ts
packages/api/tests/factories/sbom.ts
packages/websocket/src/cache/dispatch.ts                (map the export object type)
packages/translations/translations/{en,ja}.json         (sbomModule.* and the shared keys)
packages/ui/src/svgs/ai-bom-upload.svg                  (the only missing illustration)

apps/dashboard/src/features/sbom/
  queries/sbom.ts                 keys + queryOptions + mutations
  utils/                          pure ports of the model getters, PURL, version range, status, params
  contexts/navigation-context.ts  SbomTarget navigation, supplied by each host
  components/                     shared pieces: scan-status, component-status, app-logo, app-platform,
                                  summary-header, summary-bar, list-state, scan-report-drawer/*
  pages/apps/, app-scans/, scan-details/, component-details/, component-inventory/, upselling/
  route-screens.tsx               standalone hosts: read the router, render the pages
apps/dashboard/src/embed/pages/sbom/{index.tsx,pages.tsx,README.md,index.test.tsx}
apps/dashboard/src/embed/pages/index.ts                 (register Sbom, SbomUpselling)
apps/dashboard/src/routes/_authenticated/dashboard/sbom/*.tsx
apps/dashboard/tests/factories/sbom.ts, apps/dashboard/tests/sbom.ts (MSW handlers)

apps/irene/app/templates/authenticated/dashboard/sbom*.hbs  (mount <ReactComponent>)
apps/irene/app/routes|controllers/authenticated/dashboard/sbom/*  (strip model hooks and breadcrumbs)
apps/irene/app/components/sbom/embed-skeleton/list/                (placeholder for the list pages)
```

## Review Focus

1. **An outdated scan (`sbom_file.is_outdated`):**
   - No tab bar, forced list view, and an "Overview" heading.
   - The tree toolbar is hidden, and `view_type=tree` in the URL is ignored.
   - On the component page, no dependency tree is shown.
   - _Test in Task 9 and Task 12._
2. **A scan still pending, in progress or failed:**
   - The status panel replaces the body: in-progress art for pending and in progress, no-result art for failed.
   - The header has no "view report" button. On the apps list the row action menu hides "view report".
   - _Test in Task 6 and Task 9._
3. **A bad `:parent` in a component URL:**
   - The page shows a `parentComponentNotFound` error toast.
   - It then replaces the address with parent `0` instead of drawing a tree for the wrong parent.
   - _Test in Task 12._
4. **Filters that collide:**
   - Switching tab resets search, AI class, confidence, type, dependency, ordering and offset.
   - Choosing tree view clears the list filters.
   - Every filter change sends the offset back to 0.
   - A filtered empty list shows "no components found" under the table head, not the empty-state illustration.
   - _Test in Task 9 and Task 11._
5. **A report or export that is still generating:**
   - The report row shows "generating…" until a websocket `SbomReportCounter` arrives, then shows download and copy.
   - The XLSX export waits on the `sbom-component-export` record and opens the URL once it reaches completed.
   - Failed shows `exportFailed`.
   - _Test in Task 7 and Task 13._

---

### Task 0: Base the branch and bring in what other branches already built

**Files:**

- Copy (newest version per `git log -1 --format=%cs <branch> -- <path>`):
  - `apps/dashboard/src/hooks/use-debounced-value.ts` (+ test), from `origin/PD-2701-build-organization-settings-page`
  - `apps/dashboard/src/utils/document-title.ts` (+ test), from `origin/migration/privacy-module`
  - `packages/api/src/services/file/*` and `apps/dashboard/src/queries/{file,project}.ts`, from the newer of `origin/PD-2726-build-store-release-readiness-page` and `origin/migration/privacy-module`
  - `apps/dashboard/src/features/store-release-readiness/{components/upselling.tsx,utils/upsell-storage.ts}` (+ tests), as the template for Task 14. Read it; do not import it.

- [ ] **Step 1:** Rebase `PD-2740-build-sca-pages-sbom` onto `origin/develop`, which is ahead with the shared ak components: `ak-app-icon`, `ak-filter-dropdown`, `ak-progress-bar`, `ak-route-breadcrumbs`, `renderAtRoute`.
  - Run: `git fetch && git rebase origin/develop`
  - Expected: `git log --oneline origin/develop..HEAD` is empty.
- [ ] **Step 2:** For each path above, run `git checkout <branch> -- <path>`, plus its exports-map entries and any dependencies `develop` lacks. In zsh, quote `"${B}:path"`.
- [ ] **Step 3:** Record the irene commit the vendored `apps/irene` matches. Use the commit that `update-vendored-irene` last pulled. It goes in `QA-SCENARIOS.md` in Task 16.
- [ ] **Step 4:** Run `npx turbo type-check lint test --force`. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The debounce hook, document title, file service and project queries the SBOM screens share with the other migration branches.`

### Task 1: The `sbom` API service

**Files:**

- Create: `packages/api/src/services/sbom/{endpoints,types,service,index}.ts`, `service.test.ts`
- Create: `packages/api/tests/factories/sbom.ts`, exported from `packages/api/tests/factories/index.ts`

**Interfaces — Produces:**

```ts
// endpoints.ts — every path built off API_NAMESPACES.v2
SbomEndpoints = {
  projects: () => 'api/v2/sb_projects',
  project: (id) => `api/v2/sb_projects/${id}`,
  projectFiles: (projectId) => `api/v2/sb_projects/${projectId}/sb_files`,
  file: (fileId) => `api/v2/sb_files/${fileId}`,
  scanSummary: (projectId, fileId) => `api/v2/sb_projects/${projectId}/sb_files/${fileId}/summary`,
  fileComponents: (fileId) => `api/v2/sb_files/${fileId}/sb_file_components`,
  aiSummary: (fileId) => `api/v2/sb_files/${fileId}/sb_file_components/ai_summary`,
  component: (id) => `api/v2/sb_file_component/${id}`,
  componentDependencies: (id) => `api/v2/sb_file_component/${id}/dependencies`,
  componentParents: (id) => `api/v2/sb_file_component/${id}/parents`,
  vulnerabilityAudits: (id) => `api/v2/sb_file_component/${id}/sb_vulnerability_audits`,
  fileReports: (fileId) => `api/v2/sb_files/${fileId}/sb_reports`,
  report: (id) => `api/v2/sb_reports/${id}`, // 'sample' is an id
  reportGenerate: (id, type) => `api/v2/sb_reports/${id}/${type}/generate`,
  reportDownloadUrl: (id, type) => `api/v2/sb_reports/${id}/${type}/download_url`,
  inventory: () => 'api/v2/sb_components',
  inventoryExport: (componentId) => `api/v2/sb_components/${componentId}/export`,
  inventoryProjects: (componentId) => `api/v2/sb_components/${componentId}/sb_projects`,
  featureRequest: () => 'api/v2/feature_request/sbom',
};
```

- `types.ts` declares three things:
  - The API shapes, with the server's snake_case field names: `ApiSbomProject`, `ApiSbomFile`, `ApiSbomScanSummary`, `ApiSbomComponent`, `ApiSbomAiSummary`, `ApiSbomVulnerabilityAudit` (embedded `sb_vulnerability`), `ApiSbomReport`, `ApiSbomInventoryComponent`, `ApiSbomComponentExport`, `ApiPage<T>`.
  - The normalised camelCase shapes the screens read: `SbomProject`, `SbomFile`, and so on. Field lists are copied from `apps/irene/app/models/sbom-*.ts`.
  - The status constants, copied from the Ember models:
    - `SBOM_SCAN_STATUS = { PENDING: 1, IN_PROGRESS: 2, COMPLETED: 3, FAILED: 4 }`
    - `SBOM_REPORT_STATUS = { PENDING: 1, STARTED: 2, IN_PROGRESS: 3, COMPLETED: 4, FAILED: 5 }`
    - `SBOM_VULNERABILITY_SEVERITY = { UNKNOWN: 1, NONE: 2, INFO: 3, LOW: 4, MEDIUM: 5, HIGH: 6, CRITICAL: 7 }`
    - `type SbomReportType = 'pdf' | 'cyclonedx_json_file'`
    - `type SbomArtifactClass` (the eight classes)
- `service.ts` exports `SbomService` with one function per call:
  - `listProjects(params: { limit; offset; q?; platform? })`
  - `getProject`, `listProjectFiles`, `getFile`, `getScanSummary`
  - `listFileComponents(fileId, query: SbomComponentListQuery)`
  - `listComponentDependencies(componentId, { limit, offset })`, `listComponentParents(componentId)`
  - `getAiSummary`, `getComponent`, `listVulnerabilityAudits`
  - `listFileReports`, `getSampleReport`, `generateReport(id, type)`, `getReportDownloadUrl(id, type)`
  - `listInventory({ limit; offset; q; component_type? })`, `exportInventoryComponent`, `listInventoryProjects(componentId, { limit; offset; history? })`
  - `requestFeature()`
- Every service function:
  - takes an `AbortSignal`;
  - normalises through a transform;
  - goes through `@irene/api/utils/errors`.
- `exportInventoryComponent` tags its response with `tagRecordForCaching('sbom-component-export', …)`.

- [ ] **Step 1: Write the failing tests** in `service.test.ts`. One `describe` per endpoint group, through MSW and the API factories:
  - `lists SBOM projects with the platform only when it is not -1`: assert `request.url.searchParams.has('platform')` is false for -1 and equals `'1'` for 1.
  - `sends the list filters only in list view and only type=1 in tree view`: `listFileComponents(id, { type: 1, limit: 25, offset: 0 })` sends `type=1` and no `q`. A list query sends `q`, `is_dependency`, `component_type=library`, `is_ai_component`, `ai_artifact_class`, `ai_confidence`, `ordering` only when set.
  - `turns a vulnerability audit's version ranges into objects and drops duplicates`: two identical `versions` entries yield one; an unparsable `version_range` yields `null`.
  - `asks for the download URL of a report by type`: `GET …/sb_reports/{id}/pdf/download_url` resolves `{ url }`.
  - `tags an export response for the cache`: `exportInventoryComponent` returns `{ id, status, downloadUrl }` and is tagged.
  - `reports a refused request through getApiErrorStatus`: a 404 on `getComponent` rejects with status 404.
- [ ] **Step 2:** Run `pnpm --filter @irene/api exec vitest run src/services/sbom`. Expected: FAIL (module not found).
- [ ] **Step 3:** Implement `endpoints.ts`, `types.ts`, `service.ts`, `index.ts` and the factories:
  - `buildApiSbomProject`, `buildApiSbomFile`, `buildApiSbomComponent`, `buildApiSbomAiComponent`, `buildApiSbomVulnerabilityAudit`, `buildApiSbomReport`, `buildApiSbomInventoryComponent`, `buildApiSbomScanSummary`, `buildApiSbomAiSummary`
  - Each builder uses faker and takes `overrides`.
  - Use a separate builder per shape: plain component, AI component, ML model.
  - Before writing the query-string building, open irene against staging and copy the exact query strings it sends for the dependencies and parents calls. `store.query` forwards every key it is given, so check whether `sbomFileId`, `componentId` and `type` reach the server.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The SBOM service, with its endpoints, normalised types and factories.`

### Task 2: Realtime wiring for reports and exports

**Files:** `packages/websocket/src/events*` (the `WebsocketCounter` union), `packages/websocket/src/cache/dispatch.ts`, their tests

**Interfaces — Produces:**

- The `useWebsocketSignal('SbomReportCounter', cb)` signal.
- `useWebsocketRecord('sbom-component-export', id)` resolves once the server reports the record.

- [ ] **Step 1: Write the failing tests:**
  - `raises SbomReportCounter when the server counts an SbomReport`
  - `refreshes a cached sbom-component-export when the server names it in an object event`
  - Name the object type the server sends exactly as irene's `services/websocket.ts` handles it; read it there.
- [ ] **Step 2:** Run `pnpm --filter @irene/websocket test`. Expected: FAIL.
- [ ] **Step 3:** Implement:
  - Add `SbomReport` to the counter union if it is missing.
  - Add the export's object type to `_RECORD_TYPE_BY_OBJECT_TYPE` → `'sbom-component-export'`. It is already in `API_RECORD_TYPES`.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: Websocket signals for SBOM report counts and component export updates.`

### Task 3: Translations, the missing illustration and `semver`

**Files:** `packages/translations/translations/{en,ja}.json`, `packages/ui/src/svgs/ai-bom-upload.svg` (+ `svgs/index.test.tsx`), `apps/dashboard/package.json`

- [ ] **Step 1: Port the keys.** Copy every key the inventory lists from `apps/irene/translations/{en,ja}.json`:
  - The 49 `sbomModule.*` keys React lacks.
  - The shared top-level keys it uses: `dependencyTree`, `multipleParents`, `highlightedNodeTooltip`, `viewMore`, `goToParent`, `goToTop`, `collapseAll`, `dependencyTypes.*`, `chipStatus.*`, `knownVulnerabilitiesEmptyText` (under `sbomModule`), `reportPasswordDetail`, `passwordCopied`, `generating`, `generateReport`, `referenceLink`.
  - Check each key with the diff script below.
  - Add one new key, `sbomModule.componentsLoadFailed`, holding irene's hard-coded English. Put the English in `ja.json` too.
- [ ] **Step 2:** Rewrite `sbomModule.staleVersionDataTooltip`, which irene renders `htmlSafe`, as a rich message with its markup inside the message, per review-react-migration §10.
- [ ] **Step 3:** Copy `apps/irene/public/images/sbom-upselling.png` to the dashboard's public images. Copy `ak-svg/ai-bom-upload` into `packages/ui/src/svgs/` and register it.
- [ ] **Step 4:** Run `pnpm --filter @irene/dashboard add semver && pnpm --filter @irene/dashboard add -D @types/semver`.
- [ ] **Step 5: Verify.**
  - Run this, which prints nothing missing:
    ```bash
    node -e 'const r=require("./packages/translations/translations/en.json"),i=require("./apps/irene/translations/en.json");const f=(o,p="")=>Object.entries(o).flatMap(([k,v])=>typeof v==="object"?f(v,p+k+"."):[p+k]);const a=new Set(f(r));console.log(f(i.sbomModule,"sbomModule.").filter(k=>!a.has(k)))'
    ```
  - Then run `pnpm --filter @irene/translations test && pnpm --filter @irene/ui test -- svgs`.
- [ ] **Step 6: Commit** `ADD: The SBOM translations, the AI-BOM upload illustration and semver.`

### Task 4: Feature foundation — queries, model utils, navigation, test fixtures

**Files:**

- Create: `apps/dashboard/src/features/sbom/queries/sbom.ts` (+ test)
- Create: `apps/dashboard/src/features/sbom/utils/{component.ts,version-range.ts,purl.ts,status.ts,list-params.ts}` (+ tests)
- Create: `apps/dashboard/src/features/sbom/contexts/navigation-context.ts`
- Create: `apps/dashboard/tests/factories/sbom.ts` (re-exported), `apps/dashboard/tests/sbom.ts`

**Interfaces — Produces:**

```ts
sbomKeys = { all: () => ['sbom'], projects: (p) => [...all(), 'projects', p], project: (id) => …,
  projectFiles: (id, p) => …, file: (id) => …, scanSummary: (pid, fid) => …,
  fileComponents: (fid, q) => …, aiSummary: (fid) => …, component: (id) => …,
  dependencies: (id, p) => …, parents: (id) => …, vulnerabilities: (id, p) => …,
  fileReports: (fid) => …, sampleReport: () => …, inventory: (p) => …, inventoryProjects: (id, p) => … }
sbomProjectsQuery(params), sbomProjectQuery(id), sbomProjectFilesQuery(id, params), sbomFileQuery(id),
sbomScanSummaryQuery(pid, fid), sbomFileComponentsQuery(fid, query), sbomAiSummaryQuery(fid) /* errors → null */,
sbomComponentQuery(id), sbomParentsQuery(id), sbomVulnerabilitiesQuery(id, params), sbomFileReportsQuery(fid),
sbomInventoryQuery(params) /* enabled only when q.trim().length >= 3 */, sbomInventoryProjectsQuery(id, params)
useGenerateSbomReport(fileId) /* invalidates sbomKeys.fileReports(fileId) only */
useDownloadSbomReport(), useExportInventoryComponent(), useRequestSbomFeature()

// utils/component.ts — pure ports of the Ember model getters
componentDisplayName(c), cleanVersion(v), isMLModel(type), isPlatformManagedAi(c), aiTypeLabelKey(c),
aiFamily(c), aiPurposeDisplay(c), evidenceLocations(c), primaryLink(c), isComponentOutdated(c) /* semver.compare === -1 */,
latestVersionDisplay(c) /* '-' when semver.lt(latest, version) */, componentStatusChip(c) /* 'unknown'|'vulnerable'|'secure' */
// utils/version-range.ts
parseVersions(versions), humanizedVersionRange(range): { affectedRange, fixedRange } | null
// utils/purl.ts
componentPurl(bomRef, …) // `pkg:{ecosystem}/{group/}{name}@{version}`, as component-tree builds it
// utils/status.ts
scanStatusChip(file?: SbomFile): { labelKey, color } // no file → chipStatus.neverInitiated
// utils/list-params.ts
readAppsParams(search), appsSearch(params), readScanDetailsParams(search, file), scanDetailsSearch(params), …

// contexts/navigation-context.ts
type SbomTarget =
  | { page: 'apps' } | { page: 'inventory' }
  | { page: 'appScans'; projectId: string }
  | { page: 'scanDetails'; projectId: string; fileId: string }
  | { page: 'componentDetails'; projectId: string; fileId: string; componentId: string; parentId: string; tab: 'overview' | 'vulnerabilities' }
  | { page: 'file'; fileId: string }              // leaves the module: openThroughHost in the embed
interface SbomNavigation { hrefOf(target: SbomTarget): string; open(target: SbomTarget, opts?: { replace?: boolean }): void }
SbomNavigationProvider, useSbomNavigation()
```

`apps/dashboard/tests/sbom.ts` exports `mockSbomModule(fixture: Partial<SbomFixture>)`. It registers MSW handlers for every `SbomEndpoints` path, answers in the DRF page envelope, and returns spies on the requests.

- [ ] **Step 1: Write the failing tests.** Each test asserts against values built in the test.
  - `version-range.test.ts`:
    - `reads a range with only an upper bound as "<= x"`
    - `reads a range from a version to an exclusive bound as ">= a, < b" with b as the fixed version`
    - `treats "0" and blank as empty`
    - `returns null when nothing is affected or fixed`
    - Copy every case from `apps/irene/tests/unit/models/sbom-vulnerability-audit-test.js`.
  - `component.test.ts`:
    - `labels an ML model component as unknown whatever its vulnerability count`
    - `labels supporting, tokenizer, config, cloud_endpoint and platform_managed_ai as unknown`
    - `marks a component outdated only when semver says its version is lower`
    - `shows "-" as the latest version when it is lower than the current one`
    - `strips surrounding quotes from versions`
  - `status.test.ts`:
    - `shows never initiated when the project has no SBOM file`
    - `maps pending and in progress to warn, completed to success, failed to error`
  - `list-params.test.ts`:
    - `fills the apps defaults: limit 10, offset 0, platform -1`
    - `forces list view and the SBOM tab for an outdated file`
    - `forces list view on the AI-BOM tab`
    - `drops a cleared filter from the search`
  - `queries/sbom.test.ts`:
    - `builds every key on sbomKeys.all()`
    - `does not ask for inventory below three characters`
    - `answers null for the AI summary when the request fails`
- [ ] **Step 2:** Run `pnpm --filter @irene/dashboard exec vitest run src/features/sbom`. Expected: FAIL.
- [ ] **Step 3:** Implement. The Ember getters are the spec. Port `aiTypeLabel` and `aiPurposeFallback` as key maps, with literal `akMT` ids at the call site.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: SBOM queries, model helpers, navigation context and test fixtures.`

### Task 5: Shared SBOM components

**Files:** `apps/dashboard/src/features/sbom/components/`:

- `scan-status.tsx`
- `component-status.tsx`
- `app-logo.tsx`, `app-platform.tsx` (use `ak-app-icon` and `ak-platform-icon`)
- `summary-header.tsx`
- `summary-bar.tsx`
- `list-state.tsx`
- `index.test.tsx`

**Interfaces — Produces:**

- `<SbomScanStatus file?>`
- `<SbomComponentStatus component>`: accepts a file component or an inventory component.
- `<SbomAppLogo project lastFile?>`
- `<SbomAppPlatform platform bordered?>`
- `<SbomSummaryHeader summary actions? collapsible?>`: collapsible content starts collapsed, behind an arrow icon button with an accessible name.
- `<SbomSummaryBar items: { iconName; label; value; onValueClick?; isNewFeature?; hideDivider?; isPrimary? }[]>`
- `<SbomListState isEmpty isPending emptyTitle emptyDescription? illustration skeletonColumns? height?>`: replaces `EmptyLoadingView`. When pending with `skeletonColumns`, it draws an `ak-table` skeleton with those columns and 8 rows. Otherwise it renders its children.

- [ ] **Step 1: Write the failing tests:**
  - `shows the stale-vulnerability icon with its tooltip when is_stale_vuln_data is set`
  - `shows the stale-version icon only when the component is not already outdated`
  - `shows an outdated chip beside the status when a newer version exists`
  - `hides the collapsible summary until the toggle is pressed`
  - `draws skeleton rows with the given columns while pending`
  - `shows the empty illustration and title when empty and not pending`
- [ ] **Step 2:** Run `…vitest run src/features/sbom/components`. Expected: FAIL.
- [ ] **Step 3:** Implement. Chips use `ak-chip` variants for warn, success, error and default. Do not restyle at the call site.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The status chips, app identity, summary header and bar, and list state the SBOM pages share.`

### Task 6: Apps list page

**Files:** `features/sbom/pages/apps/{index.tsx,apps-header.tsx,apps-table.tsx,row-actions.tsx,no-scan-modal.tsx,index.test.tsx}`; route `routes/_authenticated/dashboard/sbom/apps.tsx`; `features/sbom/route-screens.tsx`

**Interfaces:**

- Consumes `sbomProjectsQuery`, `readAppsParams`, `useSbomNavigation`, Task 5 components, and `SbomScanReportDrawer` (Task 7). Build Task 7 first, or stub the drawer behind its props until then.
- Produces `SbomAppsPage({ params: SbomAppsParams; onParamsChange(next: SbomAppsParams): void })`.

- [ ] **Step 1: Write the failing tests** (`renderAtRoute('/dashboard/sbom/apps?…')` with `mockSbomModule`):
  - `lists each project's package name, last analysed date and scan status`: assert `project.package_name`, and the date formatted `DD MMM YYYY` through the formatter.
  - `opens scan details when a row with a latest file is clicked`: the location becomes `/dashboard/sbom/apps/${p.id}/scans/${p.latest_sb_file.id}`.
  - `shows the never-initiated modal when a row has no latest file`
  - `disables the row menu when the project has no latest file`
  - `hides "view report" in the menu unless the latest scan is completed`
  - `sends platform only when one is chosen and resets the offset`: search `app_platform=1&app_offset=0`. "Clear filter" appears only while a platform is set.
  - `debounces search by 500 ms and resets the offset` (fake timers)
  - `shows the empty state when there are no projects`
  - `shows the skeleton while the list is pending`
  - `shows the error toast when the list is refused`
- [ ] **Step 2:** Run `…vitest run src/features/sbom/pages/apps`. Expected: FAIL.
- [ ] **Step 3:** Implement.
  - The header has the title, the description, a "Component inventory" button, the platform `ak-select` with All, Android and iOS, and search.
  - All, Android and iOS are translated (`all`, `android`, `ios`). irene hard-codes them; record that in Task 16.
  - Write the standalone route:
    - `validateSearch` with optional `app_limit`, `app_offset`, `app_query`, `app_platform`, each with `.catch(undefined)`.
    - `staticData.pageTitle` and `staticData.breadcrumb` mirror the `apps` controller: root crumb `sbomModule.scaBreadcrumbTitle`.
    - Render `SbomAppsRouteScreen`.
  - `SbomAppsRouteScreen`:
    - Shows the upselling page when `features.sbom` is off.
    - Handles changes with `navigate({ replace: true, search })`.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The SBOM apps list, with its platform filter, search, row menu and never-initiated notice.`

### Task 7: Scan report drawer

**Files:** `features/sbom/components/scan-report-drawer/{index.tsx,app-details.tsx,report-list.tsx,report-item.tsx,index.test.tsx}`

**Interfaces — Produces:**

- `<SbomScanReportDrawer file: SbomFile | null; project?: SbomProject; showAppDetails?: boolean; onClose(): void>`
- `<SbomReportList fileId: string>`, reusable by the file page's report drawer later.

- [ ] **Step 1: Write the failing tests:**
  - `lists the SBOM PDF with its password, and the CycloneDX JSON`
  - `lists the AI-BOM PDF only when the AI summary has components or could not be read`: three cases, `total > 0`, `total 0` and `null`.
  - `offers to generate a report that is pending or failed, and posts to generate`: `POST …/{id}/pdf/generate`.
  - `shows generating while started or in progress, and download once a SbomReportCounter arrives`: emit the signal, then the refetched report is `COMPLETED`.
  - `copies the password and confirms with passwordCopied`
  - `opens the download URL in a new tab`: spy on `window.open` with the URL and `'_blank'`.
  - `shows the empty state when the file has no reports`
  - `shows app details only when asked`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
  - Build it on `ak-drawer` (right side, width 420px) with an `ak-appbar`.
  - The copy button uses `navigator.clipboard.writeText` and has an accessible name.
  - `useWebsocketSignal('SbomReportCounter', …)` invalidates `sbomKeys.fileReports(fileId)` only.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The SBOM scan report drawer, with generate, live status, download and password copy.`

### Task 8: Past analyses page

**Files:** `features/sbom/pages/app-scans/{index.tsx,index.test.tsx}`; route `routes/_authenticated/dashboard/sbom/apps_.$sbomProjectId.scans.tsx` (new)

**Interfaces:** Produces `SbomAppScansPage({ projectId; params: { limit; offset }; onParamsChange })`.

- [ ] **Step 1: Write the failing tests:**
  - `names the app in the description and the trail`: `pastSbomAnalysesDescription` with `{projectName}` = the project's last file name. The breadcrumb reads `"Past SBOM analyses (<name>)"` under the SCA root crumb.
  - `lists version, version code, generated date and status per scan`
  - `disables view report unless the scan is completed, and does not open the row when pressed`
  - `opens scan details on row click`
  - `writes scan_limit and scan_offset when paging`
  - `shows the empty state when the app has no scans`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Load the app name from `sbomProjectQuery` → `projectQuery` (project) → last file (`queries/file.ts`).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The SBOM past analyses page for one app.`

### Task 9: Scan details — frame, status, tabs, overview and list view

**Files:** `features/sbom/pages/scan-details/`:

- `index.tsx`
- `scan-header.tsx` (summary header, stale icon, past analyses link, view report, file scan summary)
- `scan-status-panel.tsx`
- `sbom-tab.tsx` (overview bar + toolbar + tree/list switch)
- `component-list.tsx`
- `filters.tsx` (type and dependency column filters on `ak-filter-dropdown`)
- `index.test.tsx`

Update route `apps_.$sbomProjectId.scans.$sbomFileId.tsx`.

**Interfaces:** Produces `SbomScanDetailsPage({ projectId; fileId; params: SbomScanDetailsParams; onParamsChange })`.

- [ ] **Step 1: Write the failing tests:**
  - `shows the in-progress panel instead of the tabs while the scan is pending or in progress`
  - `shows the failed panel when the scan failed`
  - `shows SBOM and AI-BOM tabs only when the file is not outdated`
  - `shows an Overview heading, no toolbar and the list for an outdated file even with view_type=tree`
  - `shows total, library, framework and file counts from the scan summary`
  - `links the file name to the file page`: in the embed this calls `openThroughHost`.
  - `shows the generated date only for a completed scan, formatted MMM DD, YYYY`
  - `requests only type=1 in tree view and the list filters in list view`
  - `clears type, dependency, AI filters and search when tree view is chosen`
  - `resets search, AI class, confidence, type, dependency, ordering and offset when the tab changes`
  - `filters by component type without offering ML model`
  - `filters by dependency type: all, direct (false), transitive (true)`
  - `shows "no components found" under the head when a filter empties the list`
  - `opens component details with parent 0 on row click`
  - `shows componentsLoadFailed when the component list is refused`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
  - The tab and view rules come from `readScanDetailsParams` (Task 4).
  - The trail title is `"All components & vulnerabilities (<name>)"`, from the `scan-details` controller.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The SBOM scan details frame, status panels, tabs, overview and filtered component list.`

### Task 10: Component tree

**Files:** `features/sbom/pages/scan-details/component-tree/{index.tsx,tree-node.tsx,use-component-tree.ts,index.test.tsx}`

**Interfaces — Produces:**

- `<SbomComponentTree fileId; projectId; packageName; focus?: { componentId; parentId }; multipleParents?: ReactNode; onCollapseAllChange?(canCollapse: boolean) >`
- An imperative `collapseAll` through a `ref`.
- When `focus` is set, the tree shows the component's own branch (the component-details mode).

`use-component-tree` holds the expanded keys, the nodes per parent key and each node's page offset:

- Roots come from `listFileComponents(fileId, { type: 1, limit: 25, offset })`.
- Children come from `listComponentDependencies(componentId, { limit: 15, offset })`.
- A node's key is `parentKey:childId`.

- [ ] **Step 1: Write the failing tests:**
  - `labels each root with its PURL and status`
  - `loads 15 children when a node is expanded and shows two skeleton rows meanwhile`
  - `offers view more under the last child when the parent has more dependencies`
  - `offers view more at the foot when there are more than 25 roots`
  - `collapses every node at once`
  - `opens component details with the immediate parent's id on label click`
  - `marks the focused component with the return icon and its tooltip`
  - `scrolls to the parent row when go to parent is pressed`: assert `scrollIntoView` on the parent row.
  - `shows the empty state when the file has no components`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
  - Expand and collapse are buttons carrying `aria-expanded`.
  - "Go to top" and "go to parent" use element refs, not `getElementById`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The SBOM dependency tree, loading children and roots in pages.`

### Task 11: AI-BOM list and drawer

**Files:** `features/sbom/pages/scan-details/ai-bom/{ai-bom-list.tsx,ai-type-filter.tsx,ai-bom-drawer.tsx,index.test.tsx}`

- [ ] **Step 1: Write the failing tests:**
  - `prompts about the new feature when the scan predates AI detection and nothing is filtered`: `aibom_supported: false`.
  - `shows the total and only the AI types with a count above zero, summing tokenizer, config and supporting`
  - `filters by AI type, including supporting_artifact`
  - `shows name, type and purpose, with purpose falling back to the model category, then the class text`
  - `opens the drawer on row click with type, first location, reference link, family, purpose and associated model when present`
  - `shows locations 2 to 4 and a show more toggle beyond four, collapsed again on reopen`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The drawer is `ak-drawer` on the right, width 640px. The reference link is an external `ak-link` with `target="_blank" rel="noreferrer"`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The AI-BOM component list, its type filter and the component drawer.`

### Task 12: Component details — overview and vulnerabilities

**Files:**

- `features/sbom/pages/component-details/{index.tsx,component-summary.tsx,overview-tab.tsx,vulnerabilities-tab.tsx,vulnerability-row.tsx,index.test.tsx}`
- Routes: `apps_.$sbomProjectId.scans.$sbomFileId.components.$sbomComponentId.$sbomComponentParentId.{index,overview,vulnerabilities}.tsx`
  - `index` redirects to `overview` with `replace: true`, through `redirectToPage`.

**Interfaces:** Produces `SbomComponentDetailsPage({ projectId; fileId; componentId; parentId; tab: 'overview' | 'vulnerabilities'; onTabChange })`.

- [ ] **Step 1: Write the failing tests:**
  - `heads the page with the bom-ref up to its last colon and the name`
  - `offers the vulnerabilities tab only for a component that is not an ML model`
  - `lists type, dependency type, version, latest version, author, licences and locations "first (+N more)" when present`
  - `shows the reference link only for an ML model, and family, purpose and identification method only for AI components`
  - `shows the dependency tree only when the component is not an ML model and the file is not outdated`
  - `replaces a parent that is not one of the component's parents with 0 and shows parentComponentNotFound`
  - `lists the other parents as links under multipleParents`
  - `lists vulnerabilities with id, severity chip and CVSS score, "-" for unknown severity`
  - `expands a vulnerability to its description, affected and fixed versions and source`
  - `shows notAvailable for a missing affected or fixed version, and the empty illustration when there are none`
  - `pages vulnerabilities by 10 without touching the address`
  - `trails SCA > All components & vulnerabilities (<name>) > Component details`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Port the parent verification exactly, including `effectiveParentId`, `remainingParentLabels` and the redirect when an id is missing.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The SBOM component details page, with its summary, dependency tree, parents and vulnerabilities.`

### Task 13: Component inventory

**Files:**

- `features/sbom/pages/component-inventory/{index.tsx,type-filter.tsx,details-drawer.tsx,use-open-component-in-app.ts,index.test.tsx}`
- Route: update `component-inventory.tsx` with optional `component_limit`, `component_offset`, `component_query`, `component_type`.

- [ ] **Step 1: Write the failing tests:**
  - `prompts for a search until three characters are typed, with the minimum length hint from 1 to 2`
  - `lists name, type, version and status for a valid query`
  - `filters by type including ML model and resets the offset`
  - `follows a component_query changed from outside the page`: a notification link navigates with a new query.
  - `opens the drawer with the component's apps, and history rows when show history is ticked`: `history=true`.
  - `opens the component in an app by matching bom-ref then version`: navigates to component details with parent 0.
  - `shows componentNotFoundInApp when no component matches`
  - `downloads the XLSX at once when the export is already completed`
  - `waits for the export record to complete over the websocket, then opens its URL`
  - `shows exportFailed when the export fails or completes without a URL`
  - `disables the download button and shows the spinner while exporting`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The export waits on `useWebsocketRecord('sbom-component-export', (record) => …)`, which takes a callback and is filtered by the export's id inside it. It reads the raw `ApiSbomComponentExport` (`status`, `download_url`). The updates arrive through `model_updated` writes, as in irene; do not rely on the `object` refetch path, since no cached query holds the export. Like irene, it has no timeout; Task 16 lists that as a gap.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The SBOM component inventory, its details drawer, app drill-down and XLSX export.`

### Task 14: Upselling and the feature gate

**Files:** `features/sbom/pages/upselling/{index.tsx,storage.ts,index.test.tsx,storage.test.ts}`, shaped on the store-release-readiness copy from Task 0

- [ ] **Step 1: Write the failing tests:**
  - `introduces SCA with both feature groups of four`
  - `posts the feature request, remembers it under irene:sbom-request and shows the contact message`
  - `shows the contact message on a later visit, including for a request remembered under irene's legacy sbomRequest key`
  - `shows pleaseTryAgain when the request is refused`
  - `redirects to projects when upselling is hidden and the organization lacks SBOM`: the standalone `beforeLoad`, via `redirectToPage`, mirroring `hideUpsellUIStatus.sbom`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The SCA upselling page and the redirect for organizations that hide upselling.`

### Task 15: Embed the screen in irene

**Files:**

- Create: `apps/dashboard/src/embed/pages/sbom/{index.tsx,pages.tsx,README.md,index.test.tsx}`
- Modify: `apps/dashboard/src/embed/pages/index.ts`. Add `Sbom` and `SbomUpselling`, both lazy.
- Modify, in `apps/irene/app/`:
  - `templates/authenticated/dashboard/sbom.hbs`: `<Sbom::Upselling/>` → `<ReactComponent @name='SbomUpselling'>`.
  - `sbom/{apps,app-scans,scan-details,component-details,component-inventory}.hbs`: each becomes `<ReactComponent @name='Sbom'>` with a placeholder, and the `AkBreadcrumbs::AutoTrail` goes.
  - Delete `component-details/{overview,vulnerabilities}.hbs` and the two `*-loading.hbs`.
  - `routes/authenticated/dashboard/sbom/*.ts`: drop the `model()` hooks. Keep `sbom.ts`'s `beforeModel` and its `isSbomEnabled` model.
  - `controllers/authenticated/dashboard/sbom/*.ts`: drop the `breadcrumbs` getters, since React draws the trail.
  - Create `components/sbom/embed-skeleton/list/`.

**Interfaces:**

- Consumes every page from Tasks 6–14 and `SbomNavigationProvider`.
- Produces `Sbom = createEmbeddedScreen({...})`:
  - `basePath: '/dashboard/sbom'`
  - `defaultPath: '/dashboard/sbom/apps'`
  - `hostRouteOf: (pathname) => pathname`: moving between pages pushes, and filtering replaces.
  - `pages` for `apps`, `component-inventory`, `apps/$sbomProjectId/scans`, `apps/$sbomProjectId/scans/$sbomFileId`, and the component-details `overview` and `vulnerabilities` paths.
  - Each page carries the same `pageTitle` and `breadcrumb` static data as its standalone route.

- [ ] **Step 1: Write the failing tests** in `index.test.tsx`, mounting the way the host does:
  - `opens the page the address names`
  - `pushes the address when a list row opens scan details and replaces it when a filter changes`
  - `hands the file link to the host`
  - `names the browser tab for the open page`
- [ ] **Step 2:** Run `…vitest run src/embed/pages/sbom`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Each page reads params from the screen's router, as `privacy/pages.tsx` does: wrapped in `FullPageScreen`, supplying `SbomNavigationProvider`.
  - The placeholders are the Ember skeletons that already exist: `Sbom::ScanDetails::SkeletonLoader` for scan details, `Sbom::ComponentDetails::SkeletonLoader` for component details, and the new `Sbom::EmbedSkeleton::List` for apps, past analyses and inventory.
  - Pages draw their own pending state with `hostDrawsTheWait() ? null : <Skeleton/>`.
  - Write the README with the removal steps, as the privacy README does.
- [ ] **Step 4: Verify.**
  - Run `…vitest run src/embed && pnpm build:embed`.
  - Then `pnpm start` and visit `http://localhost:4200/dashboard/sbom/apps`. Click through to a component and press Back twice. Hard-reload to check the staged stylesheet.
  - Expected: one placeholder per entry; Back returns list → scan → apps; no second loader.
- [ ] **Step 5:** Confirm that `packages/ember-bridge/src/migrated-routes.ts` is unchanged: `git diff --stat origin/develop -- packages/ember-bridge` prints nothing.
- [ ] **Step 6: Commit** `ADD: Mount the SBOM screen inside irene's SBOM routes and drop the Ember model hooks it replaces.`

### Task 16: What the migration owes the repo, then the full review

**Files:** `DESIGN-DECISIONS.md`, `QA-SCENARIOS.md`

- [ ] **Step 1: Add to `DESIGN-DECISIONS.md`.**
  - **Differences:**
    - The platform filter labels are translated.
    - The component-list error toast is translated (`componentsLoadFailed`).
    - The scan-status "-" branch is not ported, because irene's `isPending` is undefined and never renders it.
    - The upsell storage key moves to `irene:sbom-request`, with the legacy key still read.
    - The tree is feature-local.
  - **Gaps:**
    - `FEATURE_REQUEST_EVENT` analytics has no React layer yet.
    - The XLSX export wait has no timeout, as in irene.
    - The file page's `sbom-reports` tab is still Ember's.
- [ ] **Step 2: Add a `## SBOM (SCA)` section to `QA-SCENARIOS.md`.**
  - One row per test scenario above: the five pages, the drawer states, outdated, pending and failed scans, the bad parent, export pending, and upselling hidden or shown.
  - Record the irene commit from Task 0.
- [ ] **Step 3: Review.** Run the `review-react-migration` skill over the branch and fix every failed check.
- [ ] **Step 4: Run the checks.**
  - `npx turbo type-check lint test --force && pnpm lint:css`. Expected: PASS, with coverage at or above 90% on all four columns.
  - `npm --prefix apps/irene run lint`. Expected: PASS.
- [ ] **Step 5: Commit** `ADD: The SBOM design decisions and QA scenarios.`
