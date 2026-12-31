/** Whether an integration takes events: failing when it has refused them for a while. */
export const RASP_INTEGRATION_STATUSES = ['active', 'failing', 'paused'] as const;

export type RaspIntegrationStatus = (typeof RASP_INTEGRATION_STATUSES)[number];

/** What the deliveries of an integration can be narrowed to. */
export const RASP_DELIVERY_STATUSES = ['delivered', 'waiting', 'failed'] as const;

export type RaspDeliveryStatus = (typeof RASP_DELIVERY_STATUSES)[number];
