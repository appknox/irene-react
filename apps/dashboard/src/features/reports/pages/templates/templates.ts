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

/** How long a search of the templates may be; nothing longer is worth matching. */
export const TEMPLATE_SEARCH_MAX_LENGTH = 200;

/** Every predefined template, grouped by product area. */
export const REPORT_TEMPLATES: ReportTemplate[] = [
  {
    id: 'allProjects',
    name: 'reportModule.templates.items.allProjects.name',
    description: 'reportModule.templates.items.allProjects.description',
    category: 'scan',
    kind: 'table',
    prompt:
      'List every project with its app name, package name, platform, number of uploaded files and the date of its last upload, newest first.',
  },
  {
    id: 'openIssues',
    name: 'reportModule.templates.items.openIssues.name',
    description: 'reportModule.templates.items.openIssues.description',
    category: 'scan',
    kind: 'table',
    prompt:
      'List all open findings in the latest build of each app with the app name, package name, platform, vulnerability, severity, CVSS score and status, sorted by severity from Critical to Low.',
  },
  {
    id: 'owasp2024',
    name: 'reportModule.templates.items.owasp2024.name',
    description: 'reportModule.templates.items.owasp2024.description',
    category: 'scan',
    kind: 'chart',
    prompt:
      'Count the open findings in the latest build of each app by OWASP Mobile Top 10 2024 category and severity.',
  },
  {
    id: 'recentScans',
    name: 'reportModule.templates.items.recentScans.name',
    description: 'reportModule.templates.items.recentScans.description',
    category: 'scan',
    kind: 'table',
    prompt:
      'List the files uploaded in the last 14 days with the app name, package name, platform, version and upload date, newest first.',
  },
  {
    id: 'criticalByApp',
    name: 'reportModule.templates.items.criticalByApp.name',
    description: 'reportModule.templates.items.criticalByApp.description',
    category: 'scan',
    kind: 'chart',
    prompt:
      'Count the open Critical findings in the latest build of each app, showing only apps with at least one, most first.',
  },
  {
    id: 'sbomSummary',
    name: 'reportModule.templates.items.sbomSummary.name',
    description: 'reportModule.templates.items.sbomSummary.description',
    category: 'sbom',
    kind: 'chart',
    prompt:
      'For each app, show the total components, vulnerable components and outdated components from its latest SBOM scan.',
  },
  {
    id: 'riskyPerApp',
    name: 'reportModule.templates.items.riskyPerApp.name',
    description: 'reportModule.templates.items.riskyPerApp.description',
    category: 'sbom',
    kind: 'chart',
    prompt:
      'Show the number of vulnerable components and outdated components for each app from its latest SBOM scan, sorted by vulnerable components, most first.',
  },
  {
    id: 'vulnerableComponents',
    name: 'reportModule.templates.items.vulnerableComponents.name',
    description: 'reportModule.templates.items.vulnerableComponents.description',
    category: 'sbom',
    kind: 'table',
    prompt:
      'List the components with known vulnerabilities in the latest SBOM scan of each app, with the app name, component name, version and the vulnerability IDs with their CVSS scores.',
  },
  {
    id: 'outdatedComponents',
    name: 'reportModule.templates.items.outdatedComponents.name',
    description: 'reportModule.templates.items.outdatedComponents.description',
    category: 'sbom',
    kind: 'table',
    prompt:
      'List the components that have a newer version available in the latest SBOM scan of each app, with the app name, component name, current version and latest version.',
  },
  {
    id: 'aiComponents',
    name: 'reportModule.templates.items.aiComponents.name',
    description: 'reportModule.templates.items.aiComponents.description',
    category: 'sbom',
    kind: 'table',
    prompt:
      'List the AI components in the latest SBOM scan of each app with the app name, component name, version, AI artifact class and model name.',
  },
  {
    id: 'trackers',
    name: 'reportModule.templates.items.trackers.name',
    description: 'reportModule.templates.items.trackers.description',
    category: 'privacyShield',
    kind: 'table',
    prompt:
      'List the trackers found in the latest privacy analysis of each app, with the app name, package name, platform and tracker name.',
  },
  {
    id: 'privacyDone',
    name: 'reportModule.templates.items.privacyDone.name',
    description: 'reportModule.templates.items.privacyDone.description',
    category: 'privacyShield',
    kind: 'table',
    prompt:
      'List the apps whose latest privacy analysis has completed, with the app name, package name, platform and the date it was last scanned.',
  },
  {
    id: 'privacyFailed',
    name: 'reportModule.templates.items.privacyFailed.name',
    description: 'reportModule.templates.items.privacyFailed.description',
    category: 'privacyShield',
    kind: 'table',
    prompt:
      'List the apps whose latest privacy analysis failed, with the app name, package name, platform and the date it was last scanned.',
  },
  {
    id: 'pii',
    name: 'reportModule.templates.items.pii.name',
    description: 'reportModule.templates.items.pii.description',
    category: 'privacyShield',
    kind: 'table',
    prompt:
      'List the PII found in the latest privacy analysis of each app, with the app name, package name, PII type and the data found.',
  },
  {
    id: 'highRiskServers',
    name: 'reportModule.templates.items.highRiskServers.name',
    description: 'reportModule.templates.items.highRiskServers.description',
    category: 'privacyShield',
    kind: 'table',
    prompt:
      'List the servers in high-risk countries that each app connects to in its latest privacy analysis, with the app name, domain, IP, country and the high-risk reason.',
  },
  {
    id: 'inventory',
    name: 'reportModule.templates.items.inventory.name',
    description: 'reportModule.templates.items.inventory.description',
    category: 'storeknox',
    kind: 'table',
    prompt:
      'List every app in my Storeknox inventory with its title, package name, platform, developer, monitoring status and the date it was last monitored.',
  },
  {
    id: 'needsAction',
    name: 'reportModule.templates.items.needsAction.name',
    description: 'reportModule.templates.items.needsAction.description',
    category: 'storeknox',
    kind: 'table',
    prompt:
      'List the apps in my Storeknox inventory whose monitoring status is Needs Action, with the title, package name, platform and the date they were last monitored.',
  },
  {
    id: 'monitoringOff',
    name: 'reportModule.templates.items.monitoringOff.name',
    description: 'reportModule.templates.items.monitoringOff.description',
    category: 'storeknox',
    kind: 'table',
    prompt:
      'List the apps in my Storeknox inventory with monitoring disabled, with the title, package name, platform and the date they were added.',
  },
  {
    id: 'fakeApps',
    name: 'reportModule.templates.items.fakeApps.name',
    description: 'reportModule.templates.items.fakeApps.description',
    category: 'storeknox',
    kind: 'table',
    prompt:
      'List the fake apps found for my Storeknox inventory apps, with the inventory app, fake app title, package name, developer, store URL, status and when it was found.',
  },
  {
    id: 'unscannedVersions',
    name: 'reportModule.templates.items.unscannedVersions.name',
    description: 'reportModule.templates.items.unscannedVersions.description',
    category: 'storeknox',
    kind: 'table',
    prompt:
      'List the store versions of my Storeknox inventory apps that have not been scanned by Appknox, with the app title, package name, platform, version and when it was found.',
  },
  {
    id: 'rejectionRisk',
    name: 'reportModule.templates.items.rejectionRisk.name',
    description: 'reportModule.templates.items.rejectionRisk.description',
    category: 'storeReleaseReadiness',
    kind: 'table',
    prompt:
      'List the apps whose latest store release readiness scan has a high rejection risk verdict, with the app name, platform, blocker count, warning count and scan date.',
  },
  {
    id: 'blockers',
    name: 'reportModule.templates.items.blockers.name',
    description: 'reportModule.templates.items.blockers.description',
    category: 'storeReleaseReadiness',
    kind: 'table',
    prompt:
      'List the failed blocker checks in the latest store release readiness scan of each app, with the app name, platform, check title, category, guideline reference and what is expected.',
  },
  {
    id: 'failedChecks',
    name: 'reportModule.templates.items.failedChecks.name',
    description: 'reportModule.templates.items.failedChecks.description',
    category: 'storeReleaseReadiness',
    kind: 'table',
    prompt:
      'List the failed checks in the latest store release readiness scan of each app, with the app name, platform, check title, category and severity, sorted by severity.',
  },
  {
    id: 'permissionFindings',
    name: 'reportModule.templates.items.permissionFindings.name',
    description: 'reportModule.templates.items.permissionFindings.description',
    category: 'storeReleaseReadiness',
    kind: 'table',
    prompt:
      'List the findings in the permission category from the latest store release readiness scan of each app, with the app name, platform, check title, severity, whether it passed and the explanation.',
  },
  {
    id: 'recentReadinessScans',
    name: 'reportModule.templates.items.recentReadinessScans.name',
    description: 'reportModule.templates.items.recentReadinessScans.description',
    category: 'storeReleaseReadiness',
    kind: 'table',
    prompt:
      'List the store release readiness scans completed in the last 30 days, with the app name, platform, verdict, passed, failed, blocker and warning counts and the completion date, newest first.',
  },
  {
    id: 'notSeen7Days',
    name: 'reportModule.templates.items.notSeen7Days.name',
    description: 'reportModule.templates.items.notSeen7Days.description',
    category: 'users',
    kind: 'table',
    prompt:
      'List the users in my organization who have not logged in during the last 7 days, with their username, email, role and last login date, oldest login first.',
  },
  {
    id: 'inactiveAudit',
    name: 'reportModule.templates.items.inactiveAudit.name',
    description: 'reportModule.templates.items.inactiveAudit.description',
    category: 'users',
    kind: 'table',
    prompt:
      'Show the audit log of the inactive users in my organization, with the username, action, target and time, newest first.',
  },
  {
    id: 'allUsers',
    name: 'reportModule.templates.items.allUsers.name',
    description: 'reportModule.templates.items.allUsers.description',
    category: 'users',
    kind: 'table',
    prompt:
      'List all users in my organization with their username, email, role, whether they are active, the date they joined and their last login.',
  },
  {
    id: 'auditLog',
    name: 'reportModule.templates.items.auditLog.name',
    description: 'reportModule.templates.items.auditLog.description',
    category: 'users',
    kind: 'table',
    prompt:
      'Show the audit log of all user activity in my organization, with the username, action, target and time, newest first.',
  },
  {
    id: 'inactiveLastActivity',
    name: 'reportModule.templates.items.inactiveLastActivity.name',
    description: 'reportModule.templates.items.inactiveLastActivity.description',
    category: 'users',
    kind: 'table',
    prompt:
      'List the inactive users in my organization with their username, email, last login and their most recent activity in the audit log with its time.',
  },
];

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
