import type { PlainMessageId } from '@irene/translations/messages';

/** The product area a template reads. */
type TemplateCategory =
  'scan' | 'sbom' | 'privacyShield' | 'storeknox' | 'storeReleaseReadiness' | 'users';

/** What a template's report mostly is, which its icon shows. */
type TemplateKind = 'chart' | 'table';

/**
 * A predefined template: a title and what its report gives, both translated,
 * and the question the assistant is asked. The question is kept here, in
 * English, so every template asks Luna exactly the same thing in any language.
 */
export interface ReportTemplate {
  id: string;
  category: TemplateCategory;
  name: PlainMessageId;
  description: PlainMessageId;
  prompt: string;
  kind: TemplateKind;
}

const TEMPLATE_ROWS: {
  key: string;
  category: TemplateCategory;
  kind: TemplateKind;
  prompt: string;
}[] = [
  {
    key: 'allProjects',
    category: 'scan',
    kind: 'table',
    prompt:
      'List every project with its app name, package name, platform, number of uploaded files and the date of its last upload, newest first.',
  },
  {
    key: 'openIssues',
    category: 'scan',
    kind: 'table',
    prompt:
      'List all open findings in the latest build of each app with the app name, package name, platform, vulnerability, severity, CVSS score and status, sorted by severity from Critical to Low.',
  },
  {
    key: 'owasp2024',
    category: 'scan',
    kind: 'chart',
    prompt:
      'Count the open findings in the latest build of each app by OWASP Mobile Top 10 2024 category and severity.',
  },
  {
    key: 'recentScans',
    category: 'scan',
    kind: 'table',
    prompt:
      'List the files uploaded in the last 14 days with the app name, package name, platform, version and upload date, newest first.',
  },
  {
    key: 'criticalByApp',
    category: 'scan',
    kind: 'chart',
    prompt:
      'Count the open Critical findings in the latest build of each app, showing only apps with at least one, most first.',
  },
  {
    key: 'sbomSummary',
    category: 'sbom',
    kind: 'chart',
    prompt:
      'For each app, show the total components, vulnerable components and outdated components from its latest SBOM scan.',
  },
  {
    key: 'riskyPerApp',
    category: 'sbom',
    kind: 'chart',
    prompt:
      'Show the number of vulnerable components and outdated components for each app from its latest SBOM scan, sorted by vulnerable components, most first.',
  },
  {
    key: 'vulnerableComponents',
    category: 'sbom',
    kind: 'table',
    prompt:
      'List the components with known vulnerabilities in the latest SBOM scan of each app, with the app name, component name, version and the vulnerability IDs with their CVSS scores.',
  },
  {
    key: 'outdatedComponents',
    category: 'sbom',
    kind: 'table',
    prompt:
      'List the components that have a newer version available in the latest SBOM scan of each app, with the app name, component name, current version and latest version.',
  },
  {
    key: 'aiComponents',
    category: 'sbom',
    kind: 'table',
    prompt:
      'List the AI components in the latest SBOM scan of each app with the app name, component name, version, AI artifact class and model name.',
  },
  {
    key: 'trackers',
    category: 'privacyShield',
    kind: 'table',
    prompt:
      'List the trackers found in the latest privacy analysis of each app, with the app name, package name, platform and tracker name.',
  },
  {
    key: 'privacyDone',
    category: 'privacyShield',
    kind: 'table',
    prompt:
      'List the apps whose latest privacy analysis has completed, with the app name, package name, platform and the date it was last scanned.',
  },
  {
    key: 'privacyFailed',
    category: 'privacyShield',
    kind: 'table',
    prompt:
      'List the apps whose latest privacy analysis failed, with the app name, package name, platform and the date it was last scanned.',
  },
  {
    key: 'pii',
    category: 'privacyShield',
    kind: 'table',
    prompt:
      'List the PII found in the latest privacy analysis of each app, with the app name, package name, PII type and the data found.',
  },
  {
    key: 'highRiskServers',
    category: 'privacyShield',
    kind: 'table',
    prompt:
      'List the servers in high-risk countries that each app connects to in its latest privacy analysis, with the app name, domain, IP, country and the high-risk reason.',
  },
  {
    key: 'inventory',
    category: 'storeknox',
    kind: 'table',
    prompt:
      'List every app in my Storeknox inventory with its title, package name, platform, developer, monitoring status and the date it was last monitored.',
  },
  {
    key: 'needsAction',
    category: 'storeknox',
    kind: 'table',
    prompt:
      'List the apps in my Storeknox inventory whose monitoring status is Needs Action, with the title, package name, platform and the date they were last monitored.',
  },
  {
    key: 'monitoringOff',
    category: 'storeknox',
    kind: 'table',
    prompt:
      'List the apps in my Storeknox inventory with monitoring disabled, with the title, package name, platform and the date they were added.',
  },
  {
    key: 'fakeApps',
    category: 'storeknox',
    kind: 'table',
    prompt:
      'List the fake apps found for my Storeknox inventory apps, with the inventory app, fake app title, package name, developer, store URL, status and when it was found.',
  },
  {
    key: 'unscannedVersions',
    category: 'storeknox',
    kind: 'table',
    prompt:
      'List the store versions of my Storeknox inventory apps that have not been scanned by Appknox, with the app title, package name, platform, version and when it was found.',
  },
  {
    key: 'rejectionRisk',
    category: 'storeReleaseReadiness',
    kind: 'table',
    prompt:
      'List the apps whose latest store release readiness scan has a high rejection risk verdict, with the app name, platform, blocker count, warning count and scan date.',
  },
  {
    key: 'blockers',
    category: 'storeReleaseReadiness',
    kind: 'table',
    prompt:
      'List the failed blocker checks in the latest store release readiness scan of each app, with the app name, platform, check title, category, guideline reference and what is expected.',
  },
  {
    key: 'failedChecks',
    category: 'storeReleaseReadiness',
    kind: 'table',
    prompt:
      'List the failed checks in the latest store release readiness scan of each app, with the app name, platform, check title, category and severity, sorted by severity.',
  },
  {
    key: 'permissionFindings',
    category: 'storeReleaseReadiness',
    kind: 'table',
    prompt:
      'List the findings in the permission category from the latest store release readiness scan of each app, with the app name, platform, check title, severity, whether it passed and the explanation.',
  },
  {
    key: 'recentReadinessScans',
    category: 'storeReleaseReadiness',
    kind: 'table',
    prompt:
      'List the store release readiness scans completed in the last 30 days, with the app name, platform, verdict, passed, failed, blocker and warning counts and the completion date, newest first.',
  },
  {
    key: 'notSeen7Days',
    category: 'users',
    kind: 'table',
    prompt:
      'List the users in my organization who have not logged in during the last 7 days, with their username, email, role and last login date, oldest login first.',
  },
  {
    key: 'inactiveAudit',
    category: 'users',
    kind: 'table',
    prompt:
      'Show the audit log of the inactive users in my organization, with the username, action, target and time, newest first.',
  },
  {
    key: 'allUsers',
    category: 'users',
    kind: 'table',
    prompt:
      'List all users in my organization with their username, email, role, whether they are active, the date they joined and their last login.',
  },
  {
    key: 'auditLog',
    category: 'users',
    kind: 'table',
    prompt:
      'Show the audit log of all user activity in my organization, with the username, action, target and time, newest first.',
  },
  {
    key: 'inactiveLastActivity',
    category: 'users',
    kind: 'table',
    prompt:
      'List the inactive users in my organization with their username, email, last login and their most recent activity in the audit log with its time.',
  },
];

/** Every predefined template, grouped by product area. */
export const REPORT_TEMPLATES: ReportTemplate[] = TEMPLATE_ROWS.map(
  ({ key, category, kind, prompt }) => ({
    id: key,
    category,
    name: `reportModule.templates.items.${key}.name` as PlainMessageId,
    description: `reportModule.templates.items.${key}.description` as PlainMessageId,
    prompt,
    kind,
  })
);

/** The template with this id, if there is one. */
export const findTemplate = (id: string | undefined) =>
  REPORT_TEMPLATES.find((template) => template.id === id);

/** The templates the empty chat offers under its question box. */
export const FEATURED_TEMPLATES: ReportTemplate[] = [
  'allProjects',
  'owasp2024',
  'sbomSummary',
  'criticalByApp',
].flatMap((id) => REPORT_TEMPLATES.filter((template) => template.id === id));
