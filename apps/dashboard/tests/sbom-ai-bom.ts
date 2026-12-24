import userEvent from '@testing-library/user-event';

import { buildApiSbomAiSummary } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { buildScan, element, mockScan, type Scan } from '@tests/sbom-scan-details';
import type { ApiSbomAiSummary, ApiSbomComponent } from '@irene/api/services/sbom';

/** The body rows of the AI-BOM table. */
export const aiRows = () =>
  document.querySelectorAll<HTMLElement>('[data-test-sbom-ai-bom-table] tbody tr');

/** The text of each cell of one row. */
export const cellsOf = (row: Element) =>
  [...row.querySelectorAll('td')].map((cell) => cell.textContent);

/** A scan of an app with the given AI components, none by default. */
export const buildAiScan = (components: ApiSbomComponent[] = []) => buildScan({}, components);

/** Opens a scan on its AI-BOM tab. `summary: null` answers the AI summary with a server error. */
export async function openAiBom(
  scan: Scan,
  {
    summary = buildApiSbomAiSummary(),
    search = '',
  }: { summary?: ApiSbomAiSummary | null; search?: string } = {}
) {
  const spies = mockScan(scan, { aiSummary: summary });
  const rendered = await renderAtRoute(`${scan.path}?is_ai_component=true${search}`);

  await element('sbom-scan-ai-bom');

  return { spies, summary, user: userEvent.setup(), ...rendered };
}
