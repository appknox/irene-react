import { faker } from '@faker-js/faker';

import {
  SBOM_COMPONENT_EXPORT_STATUS,
  SBOM_REPORT_STATUS,
  SBOM_SCAN_STATUS,
  SBOM_VULNERABILITY_SEVERITY,
  type ApiSbomAiSummary,
  type ApiSbomComponent,
  type ApiSbomComponentExport,
  type ApiSbomFile,
  type ApiSbomInventoryComponent,
  type ApiSbomProject,
  type ApiSbomReport,
  type ApiSbomScanSummary,
  type ApiSbomVulnerabilityAudit,
} from '@irene/api/services/sbom';

const id = () => faker.number.int({ min: 1, max: 99999 });

export const buildApiSbomFile = (overrides: Partial<ApiSbomFile> = {}): ApiSbomFile => ({
  id: id(),
  file: id(),
  sb_project: id(),
  status: faker.helpers.arrayElement(Object.values(SBOM_SCAN_STATUS)),
  created_at: faker.date.past().toISOString(),
  completed_at: faker.date.recent().toISOString(),
  is_outdated: false,
  is_stale: false,
  composition_status: SBOM_SCAN_STATUS.COMPLETED,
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
      severity: faker.helpers.arrayElement(Object.values(SBOM_VULNERABILITY_SEVERITY)),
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
  pdf_status: faker.helpers.arrayElement(Object.values(SBOM_REPORT_STATUS)),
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
  status: faker.helpers.arrayElement(Object.values(SBOM_COMPONENT_EXPORT_STATUS)),
  download_url: faker.internet.url(),
  ...overrides,
});
