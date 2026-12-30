import Component from '@glimmer/component';

/** The plan, the apps it covers, the billing period and the date it runs to. */
const FIGURE_COUNT = 4;

/** As many rows as the invoice table shows before it is scrolled. */
const INVOICE_ROW_COUNT = 5;

/** Invoice id, date, plan, amount and status. */
const INVOICE_COLUMN_COUNT = 5;

/**
 * The frame the billing page sits in while the React bundle is on its way.
 */
export default class BillingEmbedSkeletonComponent extends Component {
  get figures() {
    return Array.from({ length: FIGURE_COUNT }, (_value, index) => index);
  }

  get invoiceRows() {
    return Array.from({ length: INVOICE_ROW_COUNT }, (_value, index) => index);
  }

  get invoiceColumns() {
    return Array.from(
      { length: INVOICE_COLUMN_COUNT },
      (_value, index) => index
    );
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'Billing::EmbedSkeleton': typeof BillingEmbedSkeletonComponent;
  }
}
