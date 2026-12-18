import type { ApiRaspIntegrationRow } from '@irene/api/services/rasp';

/**
 * The name a sink is shown and announced by: its own, or its kind when it has none.
 *
 * @param sink - The sink.
 * @returns The name.
 */
export const raspSinkName = (sink: Pick<ApiRaspIntegrationRow, 'name' | 'kind'>) =>
  sink.name || sink.kind;
