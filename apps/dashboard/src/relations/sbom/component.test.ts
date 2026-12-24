import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import { buildSbomComponent, buildSbomInventoryComponent } from '@tests/factories';

import {
  aiFamily,
  aiPurposeDisplay,
  aiTypeLabelKey,
  cleanVersion,
  componentStatusChip,
  evidenceLocations,
  externalReferenceLinks,
  hasFoundLocations,
  hasIdentifiedModelName,
  hasInventoryVersion,
  hasReachabilitySummary,
  inventoryDisplayName,
  inventoryDisplayVersion,
  inventoryTypeLabel,
  isComponentOutdated,
  isComponentStale,
  isComponentVulnerable,
  isMLModel,
  isPlatformManagedAi,
  isQuietReachabilityVerdict,
  latestVersionDisplay,
  primaryEvidenceLocation,
  primaryLink,
} from './component';

const reachability = (verdict: string) => ({
  verdict,
  path_found_count: 0,
  advisory_count: 0,
  unknown_count: 0,
});

describe('componentStatusChip', () => {
  it('labels an ML model component as unknown whatever its vulnerability count', () => {
    const component = buildSbomComponent({
      type: 'machine-learning-model',
      vulnerabilitiesCount: 5,
    });

    expect(componentStatusChip(component)).toBe('unknown');
  });

  it('labels supporting, tokenizer, config, cloud_endpoint and platform_managed_ai as unknown', () => {
    for (const aiArtifactClass of [
      'supporting',
      'tokenizer',
      'config',
      'cloud_endpoint',
      'platform_managed_ai',
    ] as const) {
      expect(
        componentStatusChip(buildSbomComponent({ aiArtifactClass, vulnerabilitiesCount: 3 }))
      ).toBe('unknown');
    }
  });

  it('labels a model class as unknown, and a library class by its vulnerabilities', () => {
    expect(componentStatusChip(buildSbomComponent({ aiArtifactClass: 'model' }))).toBe('unknown');

    expect(
      componentStatusChip(
        buildSbomComponent({ aiArtifactClass: 'library', vulnerabilitiesCount: 1 })
      )
    ).toBe('vulnerable');
  });

  it('labels a component by whether the scan found vulnerabilities on it', () => {
    expect(componentStatusChip(buildSbomComponent({ vulnerabilitiesCount: 2 }))).toBe('vulnerable');
    expect(componentStatusChip(buildSbomComponent({ vulnerabilitiesCount: 0 }))).toBe('secure');
  });

  it('labels an inventory row by its status, and an ML model row as unknown', () => {
    expect(
      componentStatusChip(
        buildSbomInventoryComponent({ componentType: 'library', status: 'VULNERABLE' })
      )
    ).toBe('vulnerable');

    expect(
      componentStatusChip(
        buildSbomInventoryComponent({ componentType: 'library', status: 'SECURE' })
      )
    ).toBe('secure');

    expect(
      componentStatusChip(
        buildSbomInventoryComponent({
          componentType: 'machine-learning-model',
          status: 'VULNERABLE',
        })
      )
    ).toBe('unknown');
  });
});

describe('versions', () => {
  it('strips surrounding quotes from versions', () => {
    const version = faker.system.semver();

    expect(cleanVersion(` "${version}" `)).toBe(version);
    expect(cleanVersion(null)).toBe('');
  });

  it('marks a component outdated only when semver says its version is lower', () => {
    expect(isComponentOutdated({ version: '1.2.0', latestVersion: '1.10.0' })).toBe(true);
    expect(isComponentOutdated({ version: '"1.2.0"', latestVersion: '"1.10.0"' })).toBe(true);
    expect(isComponentOutdated({ version: '2.0.0', latestVersion: '1.0.0' })).toBe(false);
    expect(isComponentOutdated({ version: '1.0.0', latestVersion: '1.0.0' })).toBe(false);
  });

  it('does not mark a component outdated when either version is missing or not semver', () => {
    expect(isComponentOutdated({ version: '', latestVersion: '1.0.0' })).toBe(false);
    expect(isComponentOutdated({ version: '1.0.0', latestVersion: '' })).toBe(false);
    expect(isComponentOutdated({ version: 'abc', latestVersion: '1.0.0' })).toBe(false);
    expect(isComponentOutdated({ version: '1.0.0', latestVersion: 'latest' })).toBe(false);
  });

  it('shows "-" as the latest version when it is lower than the current one', () => {
    expect(latestVersionDisplay({ version: '2.0.0', latestVersion: '1.0.0' })).toBe('-');
  });

  it('shows the latest version when it is not lower, nothing when there is none', () => {
    expect(latestVersionDisplay({ version: '1.0.0', latestVersion: '"2.0.0"' })).toBe('2.0.0');
    expect(latestVersionDisplay({ version: 'abc', latestVersion: '1.0.0' })).toBe('1.0.0');
    expect(latestVersionDisplay({ version: '', latestVersion: '1.0.0' })).toBe('1.0.0');
    expect(latestVersionDisplay({ version: '1.0.0', latestVersion: '' })).toBeNull();
  });
});

describe('type and AI class', () => {
  it('reads a machine-learning-model type as an ML model', () => {
    expect(isMLModel('machine-learning-model')).toBe(true);
    expect(isMLModel('library')).toBe(false);
  });

  it('reads the platform-managed class, and a named model', () => {
    expect(isPlatformManagedAi({ aiArtifactClass: 'platform_managed_ai' })).toBe(true);
    expect(isPlatformManagedAi({ aiArtifactClass: null })).toBe(false);

    const aiModelName = faker.lorem.word();

    expect(hasIdentifiedModelName({ aiArtifactClass: 'model', aiModelName })).toBe(true);
    expect(hasIdentifiedModelName({ aiArtifactClass: 'model', aiModelName: '' })).toBe(false);
    expect(hasIdentifiedModelName({ aiArtifactClass: 'library', aiModelName })).toBe(false);
  });

  it('gives a message id for each AI class, and none without one', () => {
    expect(aiTypeLabelKey({ aiArtifactClass: 'model' })).toBe('sbomModule.aiTypeLabel.model');
    expect(aiTypeLabelKey({ aiArtifactClass: 'tokenizer' })).toBe('sbomModule.supportingArtifact');
    expect(aiTypeLabelKey({ aiArtifactClass: null })).toBeNull();
  });

  it('names the family by the model, else the framework, else a dash', () => {
    const aiModelName = faker.lorem.word();
    const aiFrameworkName = faker.lorem.word();

    expect(aiFamily({ aiModelName, aiFrameworkName })).toBe(aiModelName);
    expect(aiFamily({ aiModelName: '', aiFrameworkName })).toBe(aiFrameworkName);
    expect(aiFamily({ aiModelName: '', aiFrameworkName: '' })).toBe('-');
  });

  it('gives the purpose as text, else the model category, else the fallback of the class', () => {
    const aiPurpose = faker.lorem.sentence();
    const aiModelCategory = faker.lorem.word();
    const base = { aiArtifactClass: 'config' as const, aiPurpose: '', aiModelCategory: '' };

    expect(aiPurposeDisplay({ ...base, aiPurpose, aiModelCategory })).toEqual({ text: aiPurpose });
    expect(aiPurposeDisplay({ ...base, aiModelCategory })).toEqual({ text: aiModelCategory });
    expect(aiPurposeDisplay(base)).toEqual({ key: 'sbomModule.aiPurposeFallback.config' });
    expect(aiPurposeDisplay({ ...base, aiArtifactClass: null })).toBeNull();
  });
});

describe('evidence and links', () => {
  it('lists where the component was found, or a dash', () => {
    const location = faker.system.filePath();

    expect(evidenceLocations({ evidence: { occurrences: { location: [location] } } })).toEqual([
      location,
    ]);

    expect(evidenceLocations({ evidence: { occurrences: { location: [] } } })).toEqual(['-']);
    expect(evidenceLocations({ evidence: null })).toEqual(['-']);

    expect(primaryEvidenceLocation({ evidence: { occurrences: { location: [location] } } })).toBe(
      location
    );

    expect(primaryEvidenceLocation({ evidence: null })).toBe('-');
  });

  it('knows whether any location was found', () => {
    expect(hasFoundLocations({ evidence: { occurrences: { location: ['a'] } } })).toBe(true);
    expect(hasFoundLocations({ evidence: { occurrences: { location: [] } } })).toBe(false);
    expect(hasFoundLocations({ evidence: null })).toBe(false);
  });

  it('lists the links of the component, or a dash', () => {
    const website = faker.internet.url();

    expect(externalReferenceLinks({ externalReferences: { website: [website] } })).toEqual([
      website,
    ]);

    expect(externalReferenceLinks({ externalReferences: null })).toEqual(['-']);

    expect(primaryLink({ externalReferences: { website: [website, faker.internet.url()] } })).toBe(
      website
    );

    expect(primaryLink({ externalReferences: { website: [] } })).toBe('-');
  });
});

describe('flags', () => {
  it('reads vulnerable, stale and the reachability summary', () => {
    expect(isComponentVulnerable({ vulnerabilitiesCount: 1 })).toBe(true);
    expect(isComponentVulnerable({ vulnerabilitiesCount: 0 })).toBe(false);

    expect(isComponentStale({ isStaleVulnData: true, isStaleVersionData: false })).toBe(true);
    expect(isComponentStale({ isStaleVulnData: false, isStaleVersionData: true })).toBe(true);
    expect(isComponentStale({ isStaleVulnData: false, isStaleVersionData: false })).toBe(false);

    expect(hasReachabilitySummary({ reachability: reachability('REACHABLE') })).toBe(true);
    expect(hasReachabilitySummary({ reachability: reachability('UNKNOWN') })).toBe(false);
    expect(hasReachabilitySummary({ reachability: reachability('UNSUPPORTED') })).toBe(false);
    expect(hasReachabilitySummary({ reachability: null })).toBe(false);
  });

  it('shows an inventory row by its name, else its reference, else a dash', () => {
    const row = buildSbomInventoryComponent();

    expect(inventoryDisplayName(row)).toBe(row.componentName);
    expect(inventoryDisplayName({ ...row, componentName: '' })).toBe(row.bomRef);
    expect(inventoryDisplayName({ ...row, componentName: '', bomRef: '' })).toBe(row.name);
    expect(inventoryDisplayName({ ...row, componentName: '', bomRef: '', name: '' })).toBe('-');
  });
});

describe('isQuietReachabilityVerdict', () => {
  it.each([
    ['UNKNOWN', true],
    ['UNSUPPORTED', true],
    [null, true],
    ['', true],
    ['NO_PATH_FOUND', false],
    ['A_NEW_VERDICT', false],
  ])('answers for %s', (verdict, quiet) => {
    expect(isQuietReachabilityVerdict(verdict)).toBe(quiet);
  });
});

describe('inventory row version and type', () => {
  it('shows the version of a row that has one, and a dash for a blank one', () => {
    const row = buildSbomInventoryComponent();

    expect(hasInventoryVersion(row)).toBe(true);
    expect(inventoryDisplayVersion(row)).toBe(row.version);
    expect(hasInventoryVersion({ ...row, version: '  ' })).toBe(false);
    expect(inventoryDisplayVersion({ ...row, version: '' })).toBe('-');
  });

  it('capitalises the type of a row, names an ML model by message id and shows a dash for no type', () => {
    const type = faker.helpers.arrayElement(['library', 'framework', 'file']);
    const row = buildSbomInventoryComponent({ componentType: type });

    expect(inventoryTypeLabel(row)).toEqual({ text: `${type[0]?.toUpperCase()}${type.slice(1)}` });

    expect(inventoryTypeLabel({ ...row, componentType: 'machine-learning-model' })).toEqual({
      key: 'sbomModule.mlModel',
    });

    expect(inventoryTypeLabel({ ...row, componentType: '' })).toEqual({ text: '-' });
  });
});
