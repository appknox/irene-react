import Component from '@glimmer/component';

interface ProjectSettingsReactSettingsSignature {
  Args: {
    /** Whether the page being drawn is a scenario's steps. */
    isStepsScenario?: boolean;

    /** Whether the page being drawn is a scenario. */
    isScenarioPage?: boolean;
  };
}

/**
 * The project's settings, drawn by the React app inside this route.
 *
 * The block is what holds the page until that app reports it has content, so
 * the wait is one placeholder rather than this one being swapped for React's
 * own halfway through. It is shaped like the frame the screen draws: the trail,
 * the title, the project card, the tab strip, then the settings below them.
 */
export default class ProjectSettingsReactSettingsComponent extends Component<ProjectSettingsReactSettingsSignature> {}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'ProjectSettings::ReactSettings': typeof ProjectSettingsReactSettingsComponent;
  }
}
