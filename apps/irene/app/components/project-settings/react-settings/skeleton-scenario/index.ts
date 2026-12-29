import Component from '@glimmer/component';

/**
 * The shape of a scenario's screen while the React app is still loading it.
 *
 * It mirrors that screen's frame: the scenario card, the two column names, the
 * row a parameter is typed into, and the parameters below them.
 */
export default class ProjectSettingsReactSettingsSkeletonScenarioComponent extends Component {
  readonly rowCount = 3;

  get parameterRows(): undefined[] {
    return new Array(this.rowCount).fill(undefined);
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'ProjectSettings::ReactSettings::SkeletonScenario': typeof ProjectSettingsReactSettingsSkeletonScenarioComponent;
  }
}
