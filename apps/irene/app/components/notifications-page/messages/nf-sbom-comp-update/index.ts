import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import type SbomInventoryService from 'irene/services/sbom-inventory';

import { type NfSbomCompUpdateContext } from './context';

export interface NotificationsPageMessagesNfSbomCompUpdateComponentArgs {
  Args: {
    context: NfSbomCompUpdateContext;
  };
}

export default class NotificationsPageMessagesNfSbomCompUpdateComponent extends Component<NotificationsPageMessagesNfSbomCompUpdateComponentArgs> {
  @service('sbom-inventory') declare sbomInventory: SbomInventoryService;
  @service('browser/window') declare window: Window;

  get displayName() {
    const { context } = this.args;

    if (context.name) {
      return context.name;
    }

    const parts = context.component_name.split('::');

    return parts[1] || context.component_name;
  }

  @action
  viewComponent() {
    this.sbomInventory.openSearch(this.args.context.component_name);
  }

  @action
  viewDirectory() {
    const url = this.args.context.registry_url;

    if (url) {
      this.window.open(url, '_blank');
    }
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'notifications-page/messages/nf-sbom-comp-update': typeof NotificationsPageMessagesNfSbomCompUpdateComponent;
  }
}
