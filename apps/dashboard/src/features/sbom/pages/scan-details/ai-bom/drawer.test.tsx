import { faker } from '@faker-js/faker';
import { waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import type { ApiSbomComponent } from '@irene/api/services/sbom';

import { buildApiSbomAiComponent } from '@tests/factories';
import { aiRows, buildAiScan, openAiBom } from '@tests/sbom-ai-bom';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';

setUpScanDetailsSession();

/** Opens the drawer of the one component listed. */
async function openDrawer(component: ApiSbomComponent) {
  const opened = await openAiBom(buildAiScan([component]));

  await waitFor(() => expect(aiRows()).toHaveLength(1));
  await opened.user.click(aiRows()[0]);

  const drawer = await element('sbom-ai-bom-drawer');

  return { ...opened, drawer };
}

/** The label and value of each field drawn, in order. */
const fields = () =>
  [...document.querySelectorAll('[data-test-sbom-ai-bom-drawer-field]')].map((field) =>
    [...field.children].map((child) => child.textContent)
  );

const locationRows = () =>
  [...document.querySelectorAll('[data-test-sbom-ai-bom-drawer-location]')].map(
    (row) => row.textContent
  );

const toggle = () => query('sbom-ai-bom-drawer-toggle');

const located = (count: number) => {
  const location = Array.from({ length: count }, () => faker.system.filePath());

  return {
    location,
    component: buildApiSbomAiComponent({ evidence: { occurrences: { location } } }),
  };
};

describe('AI-BOM component drawer', () => {
  it('opens on row click with type, first location, reference link, family, purpose and associated model', async () => {
    const location = faker.system.filePath();
    const website = faker.internet.url();

    const component = buildApiSbomAiComponent({
      evidence: { occurrences: { location: [location] } },
      external_references: { website: [website] },
    });

    const { drawer } = await openDrawer(component);

    expect(drawer).toHaveClass('w-160');
    expect(await element('sbom-ai-bom-drawer-name')).toHaveTextContent(component.name);

    expect(drawer).toHaveAccessibleName(akMT('sbomModule.componentDetails'));

    expect(fields()).toEqual([
      [akMT('sbomModule.componentType'), akMT('sbomModule.aiTypeLabel.model')],
      [akMT('sbomModule.foundInLocations'), location],
      [akMT('sbomModule.referenceLink'), website],
      [akMT('sbomModule.aiFamilyColumn'), component.ai_model_name],
      [akMT('sbomModule.aiPurposeColumn'), component.ai_purpose],
      [akMT('sbomModule.aiAssociatedModel'), component.ai_associated_model_path],
    ]);

    const link = within(drawer).getByRole('link');

    expect(link).toHaveAttribute('href', website);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(toggle()).toBeNull();
  });

  it('leaves out the fields with no value, and a name it does not have reads as a dash', async () => {
    const component = buildApiSbomAiComponent({
      name: '',
      ai_artifact_class: null,
      ai_model_name: '',
      ai_framework_name: '',
      ai_model_category: '',
      ai_purpose: '',
      ai_associated_model_path: '',
      evidence: { occurrences: { location: [] } },
      external_references: { website: [] },
    });

    await openDrawer(component);

    expect(fields()).toEqual([[akMT('sbomModule.componentType'), '-']]);
    expect(query('sbom-ai-bom-drawer-name')).toHaveTextContent('-');
  });

  it.each(['javascript:alert(1)', 'data:text/html,x', 'www.example.com'])(
    'shows %s as text rather than a link',
    async (address) => {
      const component = buildApiSbomAiComponent({
        external_references: { website: [address] },
      });

      const { drawer } = await openDrawer(component);

      expect(drawer).toHaveTextContent(address);
      expect(within(drawer).queryByRole('link')).toBeNull();
    }
  );

  it('shows locations 2 to 4 with no toggle', async () => {
    const { location, component } = located(4);

    await openDrawer(component);

    expect(fields()[1]).toEqual([akMT('sbomModule.foundInLocations'), location[0]]);
    expect(locationRows()).toEqual(location.slice(1));
    expect(toggle()).toBeNull();
  });

  it('shows a show more toggle beyond four, which shows the rest and hides them again', async () => {
    const { location, component } = located(7);
    const { user } = await openDrawer(component);

    expect(locationRows()).toEqual(location.slice(1, 4));
    expect(toggle()).toHaveTextContent(akMT('showMore'));
    expect(toggle()?.tagName).toBe('BUTTON');
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');

    await user.click(await element('sbom-ai-bom-drawer-toggle'));

    expect(locationRows()).toEqual(location.slice(1));
    expect(toggle()).toHaveTextContent(akMT('showLess'));
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');

    await user.click(await element('sbom-ai-bom-drawer-toggle'));

    expect(locationRows()).toEqual(location.slice(1, 4));
  });

  it('starts collapsed again when reopened', async () => {
    const { location, component } = located(7);
    const { user, drawer } = await openDrawer(component);

    await user.click(await element('sbom-ai-bom-drawer-toggle'));
    await user.click(within(drawer).getByRole('button', { name: akMT('close') }));
    await waitFor(() => expect(query('sbom-ai-bom-drawer')).toBeNull());

    await user.click(aiRows()[0]);
    await element('sbom-ai-bom-drawer');

    expect(locationRows()).toEqual(location.slice(1, 4));
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
  });
});
