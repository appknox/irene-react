import { faker } from '@faker-js/faker';

import type {
  ApiSbomAiSummary,
  ApiSbomComponent,
  ApiSbomComponentExport,
  ApiSbomFile,
  ApiSbomInventoryComponent,
  ApiSbomProject,
  ApiSbomReport,
  ApiSbomScanSummary,
  ApiSbomVulnerabilityAudit,
  SbomComponent,
  SbomFile,
  SbomInventoryComponent,
  SbomProject,
  SbomReport,
} from '@irene/api/services/sbom';

/*
  The statuses are written out rather than read from the service's constants.
  The test setup loads this file before the configuration tiers exist, and the
  service reads configuration when it loads.
*/
const SCAN_STATUSES = [1, 2, 3, 4] as const;
const REPORT_STATUSES = [1, 2, 3, 4, 5] as const;
const SEVERITIES = [1, 2, 3, 4, 5, 6, 7] as const;
const EXPORT_STATUSES = [1, 2, 3, 4] as const;
const COMPLETED_SCAN = 3;

/** A sequence, so no two ids built in a test collide. */
let nextId = 1;
const id = () => nextId++;

export const buildApiSbomFile = (overrides: Partial<ApiSbomFile> = {}): ApiSbomFile => ({
  id: id(),
  file: id(),
  sb_project: id(),
  status: faker.helpers.arrayElement(SCAN_STATUSES),
  created_at: faker.date.past().toISOString(),
  completed_at: faker.date.recent().toISOString(),
  is_outdated: false,
  is_stale: false,
  composition_status: COMPLETED_SCAN,
  reachability_status: null,
  reachability_error: null,
  ...overrides,
});

export const buildApiSbomProject = (overrides: Partial<ApiSbomProject> = {}): ApiSbomProject => ({
  id: id(),
  project: id(),
  name: faker.commerce.productName(),
  package_name: faker.internet.domainName(),
  icon_url: faker.image.url(),
  last_sca_analysis_on: faker.date.past().toISOString(),
  platform: faker.helpers.arrayElement([0, 1]),
  latest_file_name: faker.commerce.productName(),
  latest_file_icon_url: faker.image.url(),
  dependency_type: faker.helpers.arrayElement(['direct', 'transitive']),
  latest_sb_file: id(),
  vulnerabilities_count: null,
  status: null,
  sb_file: null,
  composition_scan_completed_at: null,
  vulnerability_scan_completed_at: null,
  ...overrides,
});

export const buildApiSbomScanSummary = (
  overrides: Partial<ApiSbomScanSummary> = {}
): ApiSbomScanSummary => ({
  component_count: faker.number.int({ min: 1, max: 1000 }),
  application_count: faker.number.int({ min: 0, max: 125 }),
  library_count: faker.number.int({ min: 0, max: 125 }),
  framework_count: faker.number.int({ min: 0, max: 125 }),
  file_count: faker.number.int({ min: 0, max: 125 }),
  machine_learning_model_count: faker.number.int({ min: 0, max: 125 }),
  ...overrides,
});

/** A library or framework component, with no AI fields set. */
export const buildApiSbomComponent = (
  overrides: Partial<ApiSbomComponent> = {}
): ApiSbomComponent => {
  const version = faker.system.semver();

  return {
    id: id(),
    sb_file: id(),
    name: faker.lorem.slug(),
    type: faker.helpers.arrayElement(['library', 'framework']),
    author: faker.person.firstName(),
    licenses: faker.helpers.arrayElements(['Apache-2.0', 'GPL v3', 'MIT', 'AGPL v3']),
    version,
    latest_version: faker.helpers.arrayElement([version, faker.system.semver()]),
    properties: [{ 'appknox:component:ecosystem': faker.lorem.word() }],
    vulnerabilities_count: faker.number.int({ min: 0, max: 20 }),
    remediation: faker.lorem.paragraph(),
    bom_ref: `maven::${faker.string.alphanumeric(10).toLowerCase()}:${faker.string
      .alphanumeric(10)
      .toLowerCase()}`,
    dependency_count: faker.number.int({ min: 0, max: 8 }),
    is_dependency: false,
    is_ai_component: false,
    ai_confidence: '',
    ai_artifact_class: null,
    ai_model_name: '',
    ai_model_category: '',
    ai_model_identification_confidence: '',
    ai_framework_name: '',
    ai_purpose: '',
    ai_associated_model_path: '',
    via: null,
    via_version: null,
    evidence: { occurrences: { location: [faker.system.filePath()] } },
    external_references: { website: [faker.internet.url()] },
    is_stale_vuln_data: false,
    is_stale_version_data: false,
    reachability: null,
    ...overrides,
  };
};

/** An AI-BOM component: a bundled model, with the fields the AI tab shows. */
export const buildApiSbomAiComponent = (
  overrides: Partial<ApiSbomComponent> = {}
): ApiSbomComponent =>
  buildApiSbomComponent({
    type: 'machine-learning-model',
    is_ai_component: true,
    ai_confidence: faker.helpers.arrayElement(['high', 'medium', 'low']),
    ai_artifact_class: 'model',
    ai_model_name: faker.lorem.slug(),
    ai_model_category: faker.lorem.word(),
    ai_model_identification_confidence: faker.helpers.arrayElement(['high', 'medium', 'low']),
    ai_framework_name: faker.lorem.word(),
    ai_purpose: faker.lorem.sentence(),
    ai_associated_model_path: faker.system.filePath(),
    ...overrides,
  });

export const buildApiSbomAiSummary = (
  overrides: Partial<ApiSbomAiSummary> = {}
): ApiSbomAiSummary => ({
  total: faker.number.int({ min: 0, max: 50 }),
  by_type: {
    model: faker.number.int({ min: 0, max: 10 }),
    library: faker.number.int({ min: 0, max: 10 }),
  },
  aibom_supported: true,
  ...overrides,
});

export const buildApiSbomVulnerabilityAudit = (
  overrides: Partial<ApiSbomVulnerabilityAudit> = {}
): ApiSbomVulnerabilityAudit => {
  const vulnerabilityId = faker.lorem.slug();

  return {
    id: id(),
    sb_vulnerability: {
      id: id(),
      vulnerability_id: vulnerabilityId,
      description: faker.lorem.sentence(),
      detail: faker.lorem.paragraph(),
      recommendation: faker.lorem.sentence(),
      source_name: 'GitHub Advisories',
      source_url: faker.internet.url(),
      ratings: [
        {
          method: 'CvssV3',
          source: { name: 'GitHub Advisories', url: faker.internet.url() },
          vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:H/A:N',
          justification: '',
        },
      ],
      score: String(faker.number.int({ min: 0, max: 10 })),
      severity: faker.helpers.arrayElement(SEVERITIES),
    },
    versions: [
      {
        version: null,
        version_range: JSON.stringify({ version: '1.0.0', less_than: faker.system.semver() }),
      },
    ],
    reachability: null,
    ...overrides,
  };
};

export const buildApiSbomReport = (overrides: Partial<ApiSbomReport> = {}): ApiSbomReport => ({
  id: id(),
  sb_file: id(),
  language: faker.helpers.arrayElement(['en', 'ja']),
  pdf_progress: faker.number.int({ min: 0, max: 100 }),
  pdf_status: faker.helpers.arrayElement(REPORT_STATUSES),
  report_password: faker.string.alphanumeric(12).toUpperCase(),
  report_type: 'sbom',
  generated_on: faker.date.recent().toISOString(),
  ...overrides,
});

export const buildApiSbomInventoryComponent = (
  overrides: Partial<ApiSbomInventoryComponent> = {}
): ApiSbomInventoryComponent => ({
  id: id(),
  name: faker.lorem.slug(),
  component_name: faker.lorem.slug(),
  version: faker.system.semver(),
  component_type: faker.helpers.arrayElement(['library', 'framework', 'file']),
  purl_type: faker.helpers.arrayElement(['maven', 'npm', 'pypi']),
  namespace: faker.internet.domainWord(),
  bom_ref: `maven::${faker.internet.domainWord()}:${faker.lorem.slug()}`,
  latest_version: faker.system.semver(),
  status: faker.helpers.arrayElement(['VULNERABLE', 'SECURE'] as const),
  ...overrides,
});

export const buildApiSbomComponentExport = (
  overrides: Partial<ApiSbomComponentExport> = {}
): ApiSbomComponentExport => ({
  id: id(),
  status: faker.helpers.arrayElement(EXPORT_STATUSES),
  download_url: faker.internet.url(),
  ...overrides,
});

/*
  The builders below make the normalised shapes the screens and the model
  helpers read, for tests that hand a record straight to a component or a
  helper rather than answering it through MSW.
*/

const idText = () => String(id());

export const buildSbomFile = (overrides: Partial<SbomFile> = {}): SbomFile => ({
  id: idText(),
  fileId: idText(),
  projectId: idText(),
  status: faker.helpers.arrayElement(SCAN_STATUSES),
  createdAt: faker.date.past().toISOString(),
  completedAt: faker.date.recent().toISOString(),
  isOutdated: false,
  isStale: false,
  compositionStatus: COMPLETED_SCAN,
  reachabilityStatus: null,
  reachabilityError: null,
  ...overrides,
});

export const buildSbomReport = (overrides: Partial<SbomReport> = {}): SbomReport => ({
  id: idText(),
  fileId: idText(),
  language: faker.helpers.arrayElement(['en', 'ja']),
  pdfProgress: faker.number.int({ min: 0, max: 100 }),
  pdfStatus: faker.helpers.arrayElement(REPORT_STATUSES),
  reportPassword: faker.string.alphanumeric(12).toUpperCase(),
  reportType: 'sbom',
  generatedOn: faker.date.recent().toISOString(),
  ...overrides,
});

export const buildSbomProject = (overrides: Partial<SbomProject> = {}): SbomProject => ({
  id: idText(),
  projectId: idText(),
  name: faker.commerce.productName(),
  packageName: faker.internet.domainName(),
  iconUrl: faker.image.url(),
  lastScaAnalysisOn: faker.date.past().toISOString(),
  platform: faker.helpers.arrayElement([0, 1]),
  latestFileName: faker.commerce.productName(),
  latestFileIconUrl: faker.image.url(),
  dependencyType: null,
  latestSbFileId: idText(),
  latestSbFile: null,
  sbFileId: null,
  vulnerabilitiesCount: null,
  status: null,
  compositionScanCompletedAt: null,
  vulnerabilityScanCompletedAt: null,
  ...overrides,
});

/** A library or framework component, with no AI fields set. */
export const buildSbomComponent = (overrides: Partial<SbomComponent> = {}): SbomComponent => {
  const version = faker.system.semver();

  return {
    id: idText(),
    fileId: idText(),
    name: faker.lorem.slug(),
    type: faker.helpers.arrayElement(['library', 'framework']),
    author: faker.person.firstName(),
    licenses: [faker.helpers.arrayElement(['Apache-2.0', 'MIT'])],
    version,
    latestVersion: version,
    properties: [{ 'appknox:component:ecosystem': faker.lorem.word() }],
    vulnerabilitiesCount: faker.number.int({ min: 0, max: 20 }),
    remediation: faker.lorem.paragraph(),
    bomRef: `maven::${faker.lorem.word()}:${faker.lorem.word()}`,
    dependencyCount: faker.number.int({ min: 0, max: 8 }),
    isDependency: false,
    isAiComponent: false,
    aiConfidence: '',
    aiArtifactClass: null,
    aiModelName: '',
    aiModelCategory: '',
    aiModelIdentificationConfidence: '',
    aiFrameworkName: '',
    aiPurpose: '',
    aiAssociatedModelPath: '',
    via: null,
    viaVersion: null,
    evidence: { occurrences: { location: [faker.system.filePath()] } },
    externalReferences: { website: [faker.internet.url()] },
    isStaleVulnData: false,
    isStaleVersionData: false,
    reachability: null,
    ...overrides,
  };
};

export const buildSbomInventoryComponent = (
  overrides: Partial<SbomInventoryComponent> = {}
): SbomInventoryComponent => ({
  id: idText(),
  name: faker.lorem.slug(),
  componentName: faker.lorem.slug(),
  version: faker.system.semver(),
  componentType: faker.helpers.arrayElement(['library', 'framework', 'file']),
  purlType: faker.helpers.arrayElement(['maven', 'npm', 'pypi']),
  namespace: faker.internet.domainWord(),
  bomRef: `maven::${faker.internet.domainWord()}:${faker.lorem.slug()}`,
  latestVersion: faker.system.semver(),
  status: faker.helpers.arrayElement(['VULNERABLE', 'SECURE'] as const),
  ...overrides,
});
