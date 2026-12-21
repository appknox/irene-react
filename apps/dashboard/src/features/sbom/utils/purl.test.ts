import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import { buildSbomComponent } from '@tests/factories';

import { componentListPurl, componentPurl } from './purl';

describe('componentPurl', () => {
  it('builds pkg:ecosystem/name@version from a two-part reference', () => {
    const component = buildSbomComponent({ bomRef: 'npm:left-pad' });

    expect(componentPurl(component)).toBe(`pkg:npm/${component.name}@${component.version}`);
  });

  it('puts the middle part of a three-part reference in front of the name as its group', () => {
    const group = faker.lorem.word();
    const component = buildSbomComponent({ bomRef: `maven:${group}:artifact` });

    expect(componentPurl(component)).toBe(
      `pkg:maven/${group}/${component.name}@${component.version}`
    );
  });

  it('falls back to generic and leaves the version off when there is none', () => {
    const component = buildSbomComponent({ bomRef: '', version: '' });

    expect(componentPurl(component)).toBe(`pkg:generic/${component.name}`);
  });
});

describe('componentListPurl', () => {
  it('appends the version to a reference that has none', () => {
    const component = buildSbomComponent({ bomRef: 'maven::group:artifact', version: '"1.2.3"' });

    expect(componentListPurl(component)).toBe('maven::group:artifact@1.2.3');
  });

  it('shows a reference that already ends in a version as it is', () => {
    const component = buildSbomComponent({ bomRef: 'pkg:npm/left-pad@1.0.0' });

    expect(componentListPurl(component)).toBe(component.bomRef);
  });

  it('shows the reference alone when the component has no version', () => {
    const component = buildSbomComponent({ version: '' });

    expect(componentListPurl(component)).toBe(component.bomRef);
  });

  it('shows the name when there is no reference, and a dash when there is no name either', () => {
    const named = buildSbomComponent({ bomRef: ' ' });

    expect(componentListPurl(named)).toBe(named.name);
    expect(componentListPurl(buildSbomComponent({ bomRef: '', name: '' }))).toBe('-');
  });
});
