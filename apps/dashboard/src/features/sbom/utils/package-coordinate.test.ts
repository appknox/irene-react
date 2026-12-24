import { describe, expect, it } from 'vitest';

import {
  catalogAlias,
  coordinateOf,
  displayCoordinate,
  ecosystemOf,
  mavenCentralUrl,
  mavenGroup,
  parentCoordinate,
} from './package-coordinate';

describe('ecosystemOf', () => {
  it.each([
    ['maven::com.adobe.xmp:xmpcore', 'maven'],
    ['MAVEN::com.adobe.xmp:xmpcore', 'maven'],
    ['cocoapods::AFNetworking', 'cocoapods'],
    ['npm::minimist', 'npm'],
    ['swift::SwiftTerm', 'other'],
    ['constructor::x', 'other'],
    ['', 'other'],
    [null, 'other'],
  ])('reads %s as %s', (bomRef, ecosystem) => {
    expect(ecosystemOf(bomRef)).toBe(ecosystem);
  });
});

describe('coordinateOf', () => {
  it.each([
    ['maven::com.adobe.xmp:xmpcore', 'com.adobe.xmp:xmpcore'],
    ['npm::minimist', 'minimist'],
    ['npm::left::pad', 'left::pad'],
    ['minimist', 'minimist'],
    ['', ''],
    [null, ''],
  ])('reads %s as %s', (bomRef, coordinate) => {
    expect(coordinateOf(bomRef)).toBe(coordinate);
  });
});

describe('displayCoordinate', () => {
  const component = { name: 'jackson-databind', version: '"2.9.1"' };

  it.each([
    ['the name without a reference', '', 'jackson-databind'],
    [
      'the group and the artifact without the version it ends in',
      'maven::com.fasterxml:jackson-databind:2.9.1',
      'maven::com.fasterxml : jackson-databind',
    ],
    [
      'another version it ends in as part of the reference',
      'maven::com.fasterxml:jackson-databind:2.9',
      'maven::com.fasterxml:jackson-databind : 2.9',
    ],
    ['a reference without a colon as it is', 'jackson-databind', 'jackson-databind'],
    ['no dangling colons for an empty group', 'cocoapods::CocoaMQTT', 'cocoapods : CocoaMQTT'],
  ])('reads %s', (_, bomRef, coordinate) => {
    expect(displayCoordinate({ ...component, bomRef })).toBe(coordinate);
  });

  it('keeps the last part when the component has no version', () => {
    expect(displayCoordinate({ ...component, version: '', bomRef: 'maven::a:b:' })).toBe(
      'maven::a:b : '
    );
  });
});

describe('parentCoordinate', () => {
  it.each([
    ['com.adobe.xmp/xmpcore', 'maven', 'com.adobe.xmp:xmpcore'],
    ['@babel/core', 'npm', '@babel/core'],
    [null, 'maven', null],
    ['', 'maven', null],
  ] as const)('spells %s for %s as %s', (via, ecosystem, coordinate) => {
    expect(parentCoordinate(via, ecosystem)).toBe(coordinate);
  });
});

describe('mavenGroup', () => {
  it.each([
    ['xerces:xercesimpl', 'xerces'],
    ['minimist', null],
    [':xercesimpl', null],
  ])('reads the group of %s as %s', (coordinate, group) => {
    expect(mavenGroup(coordinate)).toBe(group);
  });
});

describe('mavenCentralUrl', () => {
  it('names the group, the artifact and the version', () => {
    expect(mavenCentralUrl('com.fasterxml.jackson.core:jackson-databind', '2.12.7')).toBe(
      'https://central.sonatype.com/artifact/com.fasterxml.jackson.core/jackson-databind/2.12.7'
    );
  });

  it('encodes every part, so none of them can change where the link goes', () => {
    expect(mavenCentralUrl('a/../b:c?d', '1#2')).toBe(
      'https://central.sonatype.com/artifact/a%2F..%2Fb/c%3Fd/1%232'
    );
  });

  it.each([
    ['minimist', '1.2.6'],
    ['a:b:c', '1.0'],
    ['a:b', null],
    [':b', '1.0'],
  ])('is none for %s at %s', (coordinate, version) => {
    expect(mavenCentralUrl(coordinate, version)).toBeNull();
  });
});

describe('catalogAlias', () => {
  it.each([
    ['jackson-databind', 'libs.jackson.databind'],
    ['a_b-c', 'libs.a.b.c'],
  ])('writes %s as %s', (artifact, alias) => {
    expect(catalogAlias(artifact)).toBe(alias);
  });
});
