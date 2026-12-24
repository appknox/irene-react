import * as semver from 'semver';

import {
  SBOM_REACHABILITY_SCAN_STATUS,
  type SbomComponent,
  type SbomFile,
  type SbomInventoryComponent,
} from '@irene/api/services/sbom';

import { ENUMS, ENUMS_DISPLAY } from '@irene/enums';
import type { MessageId } from '@irene/translations/messages';

/** What the version helpers read, so a scan's component and an inventory row both fit. */
type Versioned = Pick<SbomComponent | SbomInventoryComponent, 'version' | 'latestVersion'>;

type AiClassed = Pick<SbomComponent, 'aiArtifactClass'>;

const ML_MODEL_TYPE =
  ENUMS_DISPLAY.SBOM_COMPONENT_TYPE_NAMES[ENUMS.SBOM_COMPONENT_TYPE.MACHINE_LEARNING_MODEL];

/** The reachability verdicts that say nothing, of a component or of one vulnerability. */
const QUIET_REACHABILITY_VERDICTS = new Set(['UNKNOWN', 'UNSUPPORTED']);

/*
  Synthetic pkg:file/* and pkg:generic/* artifacts are not tracked against
  CVE feeds, so their vulnerability count is always 0; "secure" would imply a
  check that never ran.
*/
const NO_VULNERABILITY_FEED_ARTIFACT_CLASSES = new Set([
  'model',
  'tokenizer',
  'config',
  'supporting',
  'cloud_endpoint',
  'platform_managed_ai',
]);

const AI_TYPE_LABEL_KEYS = {
  model: 'sbomModule.aiTypeLabel.model',
  library: 'sbomModule.aiTypeLabel.library',
  tokenizer: 'sbomModule.supportingArtifact',
  config: 'sbomModule.supportingArtifact',
  supporting: 'sbomModule.supportingArtifact',
  cloud_endpoint: 'sbomModule.aiTypeLabel.cloudEndpoint',
  platform_managed_ai: 'sbomModule.aiTypeLabel.platformManagedAi',
  runtime_reference: 'sbomModule.aiTypeLabel.runtimeModelReference',
} as const satisfies Record<NonNullable<SbomComponent['aiArtifactClass']>, MessageId>;

const AI_PURPOSE_FALLBACK_KEYS = {
  model: 'sbomModule.aiPurposeFallback.model',
  library: 'sbomModule.aiPurposeFallback.library',
  tokenizer: 'sbomModule.aiPurposeFallback.tokenizer',
  config: 'sbomModule.aiPurposeFallback.config',
  supporting: 'sbomModule.aiPurposeFallback.supporting',
  cloud_endpoint: 'sbomModule.aiPurposeFallback.cloudEndpoint',
  platform_managed_ai: 'sbomModule.aiPurposeFallback.platformManagedAi',
  runtime_reference: 'sbomModule.aiPurposeFallback.runtimeModelReference',
} as const satisfies Record<NonNullable<SbomComponent['aiArtifactClass']>, MessageId>;

type AiTypeLabelKey = (typeof AI_TYPE_LABEL_KEYS)[keyof typeof AI_TYPE_LABEL_KEYS];

type AiPurposeFallbackKey =
  (typeof AI_PURPOSE_FALLBACK_KEYS)[keyof typeof AI_PURPOSE_FALLBACK_KEYS];

/** The words a screen shows for a version: the server may send it quoted or padded, or send none. */
export const cleanVersion = (version: string | null | undefined) =>
  (version ?? '').trim().replace(/(^")|("$)/g, '');

/** The name a component is shown under in the inventory: its name, else its reference, else a dash. */
export const inventoryDisplayName = (component: SbomInventoryComponent) =>
  component.componentName || component.bomRef || component.name || '-';

/** Whether an inventory row has a version worth showing. */
export const hasInventoryVersion = (component: Pick<SbomInventoryComponent, 'version'>) =>
  Boolean(component.version?.trim());

/** The version of an inventory row as the table shows it; a dash when it has none. */
export const inventoryDisplayVersion = (component: Pick<SbomInventoryComponent, 'version'>) =>
  hasInventoryVersion(component) ? component.version : '-';

/**
 * The type of an inventory row as the table shows it: a dash when it has
 * none, the message id of "ML Model" for a machine-learning model, else the
 * type with its first letter capitalised.
 */
export const inventoryTypeLabel = (
  component: Pick<SbomInventoryComponent, 'componentType'>
): { text: string } | { key: 'sbomModule.mlModel' } => {
  const type = component.componentType;

  if (!type) {
    return { text: '-' };
  }

  if (isMLModel(type)) {
    return { key: 'sbomModule.mlModel' };
  }

  return { text: type.charAt(0).toUpperCase() + type.slice(1) };
};

/** Whether the type is a machine-learning model, for a scan's `type` or an inventory row's `componentType`. */
export const isMLModel = (type: string) => type === ML_MODEL_TYPE;

/** Whether the component's AI capability comes from the platform rather than from the app. */
export const isPlatformManagedAi = (component: AiClassed) =>
  component.aiArtifactClass === 'platform_managed_ai';

/** Whether the AI-BOM names the model: a model class with a model name. */
export const hasIdentifiedModelName = (
  component: Pick<SbomComponent, 'aiArtifactClass' | 'aiModelName'>
) => component.aiArtifactClass === 'model' && component.aiModelName !== '';

/** Whether the scan found vulnerabilities on the component. */
export const isComponentVulnerable = (component: Pick<SbomComponent, 'vulnerabilitiesCount'>) =>
  component.vulnerabilitiesCount > 0;

/** Whether the server holds newer vulnerability or version data than the component's scan. */
export const isComponentStale = (
  component: Pick<SbomComponent, 'isStaleVulnData' | 'isStaleVersionData'>
) => component.isStaleVulnData || component.isStaleVersionData;

/**
 * Whether there is nothing to analyse for reachability: only vulnerable
 * components are analysed, and a completed analysis without a summary passed
 * the component over.
 */
export const isReachabilityNotApplicable = (
  component: Pick<SbomComponent, 'vulnerabilitiesCount' | 'reachability'>,
  file: Pick<SbomFile, 'reachabilityStatus'>
) =>
  !isComponentVulnerable(component) ||
  (file.reachabilityStatus === SBOM_REACHABILITY_SCAN_STATUS.COMPLETED && !component.reachability);

/** Whether a verdict decides nothing, which a missing one does not either; one the client does not know is not quiet. */
export const isQuietReachabilityVerdict = (verdict?: string | null) =>
  !verdict || QUIET_REACHABILITY_VERDICTS.has(verdict);

/** Whether the component has a reachability verdict worth a summary. */
export const hasReachabilitySummary = (component: Pick<SbomComponent, 'reachability'>) =>
  !isQuietReachabilityVerdict(component.reachability?.verdict);

/**
 * The message id for the AI type of a component, `null` when it has no AI
 * class. A class the map does not know also gives `null`, as irene's
 * `key ? t(key) : '-'` does.
 */
export const aiTypeLabelKey = (component: AiClassed): AiTypeLabelKey | null => {
  const key: AiTypeLabelKey | undefined = component.aiArtifactClass
    ? AI_TYPE_LABEL_KEYS[component.aiArtifactClass]
    : undefined;

  return key ?? null;
};

/** The model or framework the AI component belongs to. */
export const aiFamily = (component: Pick<SbomComponent, 'aiModelName' | 'aiFrameworkName'>) =>
  component.aiModelName || component.aiFrameworkName || '-';

/**
 * What the AI component is for: the server's purpose or model category as
 * text, else the message id of the fallback for its class, else nothing.
 */
export const aiPurposeDisplay = (
  component: AiClassed & Pick<SbomComponent, 'aiPurpose' | 'aiModelCategory'>
): { text: string } | { key: AiPurposeFallbackKey } | null => {
  const text = component.aiPurpose || component.aiModelCategory;

  if (text) {
    return { text };
  }

  const key: AiPurposeFallbackKey | undefined = component.aiArtifactClass
    ? AI_PURPOSE_FALLBACK_KEYS[component.aiArtifactClass]
    : undefined;

  return key ? { key } : null;
};

/** Where the component was found; a dash when the evidence names no location. */
export const evidenceLocations = (component: Pick<SbomComponent, 'evidence'>) => {
  const locations = component.evidence?.occurrences?.location;

  return locations?.length ? locations : ['-'];
};

/** Whether the evidence names at least one location. */
export const hasFoundLocations = (component: Pick<SbomComponent, 'evidence'>) =>
  (component.evidence?.occurrences?.location?.length ?? 0) > 0;

/** The first place the component was found, `null` only if there were none to list. */
export const primaryEvidenceLocation = (component: Pick<SbomComponent, 'evidence'>) =>
  // `evidenceLocations` is never empty, so the `null` is unreachable; kept because irene guards it.
  evidenceLocations(component)[0] ?? null;

/** The component's links; a dash when it has none. */
export const externalReferenceLinks = (component: Pick<SbomComponent, 'externalReferences'>) => {
  const websites = component.externalReferences?.website;

  return websites?.length ? websites : ['-'];
};

/** The first link of the component, `null` only if there were none to list. */
export const primaryLink = (component: Pick<SbomComponent, 'externalReferences'>) =>
  // `externalReferenceLinks` is never empty, so the `null` is unreachable; kept because irene guards it.
  externalReferenceLinks(component)[0] ?? null;

/** Whether both versions are real semver versions, so that they can be compared. */
const areComparable = (component: Versioned) =>
  !!component.latestVersion &&
  !!component.version &&
  !!semver.valid(cleanVersion(component.version)) &&
  !!semver.valid(cleanVersion(component.latestVersion));

/** Whether a newer version exists: the component's version is lower than the latest, and both are semver. */
export const isComponentOutdated = (component: Versioned) =>
  areComparable(component) &&
  semver.compare(cleanVersion(component.version), cleanVersion(component.latestVersion)) === -1;

/**
 * The latest version as the component details show it: `null` when the
 * server sent none, a dash when the "latest" is lower than the current one,
 * which is how a pre-release build reads against an older stable.
 */
export const latestVersionDisplay = (component: Versioned) => {
  const latest = cleanVersion(component.latestVersion);
  const current = cleanVersion(component.version);

  if (!latest) {
    return null;
  }

  const isLatestLower =
    !!current && !!semver.valid(latest) && !!semver.valid(current) && semver.lt(latest, current);

  return isLatestLower ? '-' : latest;
};

/**
 * The status chip of a scan's component or an inventory row. Models and
 * supporting AI artifacts are not checked against a vulnerability feed, so
 * they read as unknown rather than secure.
 */
export const componentStatusChip = (
  component: SbomComponent | SbomInventoryComponent
): 'unknown' | 'vulnerable' | 'secure' => {
  const type = 'componentType' in component ? component.componentType : component.type;
  const aiArtifactClass = 'aiArtifactClass' in component ? component.aiArtifactClass : '';

  if (isMLModel(type) || NO_VULNERABILITY_FEED_ARTIFACT_CLASSES.has(aiArtifactClass ?? '')) {
    return 'unknown';
  }

  const isVulnerable =
    'status' in component ? component.status === 'VULNERABLE' : isComponentVulnerable(component);

  return isVulnerable ? 'vulnerable' : 'secure';
};
