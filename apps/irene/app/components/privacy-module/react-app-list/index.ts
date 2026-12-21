import Component from '@glimmer/component';

export interface PrivacyModuleReactAppListSignature {
  Args: Record<string, never>;
}

/**
 * The privacy app list, drawn by the React app inside this one.
 *
 * It takes no arguments: that app reads what the list is narrowed to and where in it the
 * reader is off the address, and writes them back there, so a reload or a shared link
 * opens on the same page of the same filtered list. Opening a row leaves this app's
 * route, which that app reports so this app transitions.
 */
export default class PrivacyModuleReactAppListComponent extends Component<PrivacyModuleReactAppListSignature> {}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'PrivacyModule::ReactAppList': typeof PrivacyModuleReactAppListComponent;
  }
}
