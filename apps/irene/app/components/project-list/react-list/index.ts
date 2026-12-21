import Component from '@glimmer/component';

/**
 * The project listing, drawn by the React app inside this route.
 *
 * The block is what holds the page until that app reports it has content, so
 * the wait is one placeholder rather than this one being swapped for React's
 * own halfway through. It is shaped like the frame the listing draws: the panel
 * of the title and filters, then the list below it.
 */
export default class ProjectListReactListComponent extends Component {}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'ProjectList::ReactList': typeof ProjectListReactListComponent;
  }
}
