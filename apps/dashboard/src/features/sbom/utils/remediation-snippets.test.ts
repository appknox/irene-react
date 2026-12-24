import { describe, expect, it } from 'vitest';
import { gradleDeclaredLine, gradleInsightCommand, upgradeSnippet } from './remediation-snippets';

const upgrade = { coordinate: 'xerces:xercesimpl', fixVersion: '2.12.2', advisories: 'GHSA-1' };

describe('upgradeSnippet', () => {
  it('pins a transitive maven dependency with a constraint', () => {
    expect(upgradeSnippet({ ...upgrade, ecosystem: 'maven', isTransitive: true })).toEqual({
      file: 'app/build.gradle.kts',
      code: `dependencies {
    constraints {
        implementation("xerces:xercesimpl:2.12.2") {
            because("GHSA-1")
        }
    }
}`,
    });
  });

  it('bumps a direct maven dependency in place', () => {
    expect(upgradeSnippet({ ...upgrade, ecosystem: 'maven', isTransitive: false })).toEqual({
      file: 'app/build.gradle.kts',
      code: `dependencies {
    implementation("xerces:xercesimpl:2.12.2")
}`,
    });
  });

  it('shows the pin of every npm package manager, as the SBOM does not say which is used', () => {
    expect(upgradeSnippet({ ...upgrade, ecosystem: 'npm', isTransitive: true })).toEqual({
      file: 'package.json',
      code: `// npm 8.3+
"overrides": { "xerces:xercesimpl": "2.12.2" }

// yarn
"resolutions": { "xerces:xercesimpl": "2.12.2" }

// pnpm
"pnpm": { "overrides": { "xerces:xercesimpl": "2.12.2" } }`,
    });
  });

  it('installs a direct npm dependency by command', () => {
    expect(upgradeSnippet({ ...upgrade, ecosystem: 'npm', isTransitive: false })).toEqual({
      file: 'package.json',
      code: 'npm install xerces:xercesimpl@2.12.2',
    });
  });

  it.each([true, false])('declares the pod and updates it, transitive %s', (isTransitive) => {
    expect(upgradeSnippet({ ...upgrade, ecosystem: 'cocoapods', isTransitive })).toEqual({
      file: 'Podfile',
      code: `pod 'xerces:xercesimpl', '~> 2.12.2'

# then: pod update xerces:xercesimpl`,
    });
  });

  it.each([true, false])('is none for any other ecosystem, transitive %s', (isTransitive) => {
    expect(upgradeSnippet({ ...upgrade, ecosystem: 'other', isTransitive })).toBeNull();
  });
});

describe('the gradle lines to look for', () => {
  it('quotes the coordinate and its version', () => {
    expect(gradleDeclaredLine('com.adobe.xmp:xmpcore', '5.1.0')).toBe(
      'implementation("com.adobe.xmp:xmpcore:5.1.0")'
    );
  });

  it('leaves no colon hanging without a version', () => {
    expect(gradleDeclaredLine('com.adobe.xmp:xmpcore', null)).toBe(
      'implementation("com.adobe.xmp:xmpcore")'
    );
  });

  it('asks gradle about the coordinate', () => {
    expect(gradleInsightCommand('xerces:xercesimpl')).toBe(`./gradlew :app:dependencyInsight \\
    --dependency xerces:xercesimpl \\
    --configuration releaseRuntimeClasspath`);
  });
});
