import Component from '@glimmer/component';

/** One stand-in row, which knows whether it draws the rule below itself. */
interface SkeletonRow {
  id: number;
  isLast: boolean;
}

/**
 * A table's shape while the screen that draws the real one is still loading.
 *
 * Three rows, which is what a first page of teams or collaborators usually
 * holds, so the placeholder is close to the height it is replaced by.
 */
export default class ProjectSettingsReactSettingsSkeletonTableComponent extends Component {
  readonly rowCount = 3;

  get rows(): SkeletonRow[] {
    return Array.from({ length: this.rowCount }, (_value, index) => ({
      id: index,
      isLast: index === this.rowCount - 1,
    }));
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'ProjectSettings::ReactSettings::SkeletonTable': typeof ProjectSettingsReactSettingsSkeletonTableComponent;
  }
}
