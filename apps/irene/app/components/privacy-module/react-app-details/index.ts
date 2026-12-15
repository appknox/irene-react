import Component from '@glimmer/component';

export interface PrivacyModuleReactAppDetailsSignature {
  Args: Record<string, never>;
}

/**
 * One app's privacy findings, drawn by the React app inside this one.
 *
 * It takes no arguments: that app reads the app and the tab off the address and routes
 * itself. The component is rendered once for all four tabs, and when the reader opens
 * one this app serves from another route, that app reports the address and this app
 * transitions there.
 */
export default class PrivacyModuleReactAppDetailsComponent extends Component<PrivacyModuleReactAppDetailsSignature> {}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'PrivacyModule::ReactAppDetails': typeof PrivacyModuleReactAppDetailsComponent;
  }
}
