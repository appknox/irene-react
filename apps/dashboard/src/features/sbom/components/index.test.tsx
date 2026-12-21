import { faker } from '@faker-js/faker';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SBOM_SCAN_STATUS } from '@irene/api/services/sbom';
import { ENUMS } from '@irene/enums';
import { AkMessageTranslate } from '@irene/translations/ak-message-translate';
import { akMT } from '@irene/translations/intl';
import { TranslationsProvider } from '@irene/translations/provider';

import {
  buildSbomComponent,
  buildSbomFile,
  buildSbomInventoryComponent,
  buildSbomProject,
} from '@tests/factories';

import { renderWithProviders } from '@tests/render';

import { SbomAppLogo } from './app-logo';
import { SbomAppPlatform } from './app-platform';
import { SbomComponentStatus } from './component-status';
import { SbomListState } from './list-state';
import { SbomScanStatus } from './scan-status';
import { SbomSummaryBar } from './summary-bar';
import { SbomSummaryHeader } from './summary-header';

/** The element of a trigger that must be on screen to be hovered. */
const hoverTarget = (selector: string) => {
  const element = document.querySelector(selector);

  if (element === null) {
    throw new Error(`${selector} is not on screen`);
  }

  return element;
};

describe('SbomScanStatus', () => {
  it('reads never initiated for an app with no scan', () => {
    renderWithProviders(<SbomScanStatus />);

    expect(screen.getByText(akMT('chipStatus.neverInitiated'))).toBeInTheDocument();
  });

  it.each([
    [SBOM_SCAN_STATUS.PENDING, akMT('chipStatus.pending')],
    [SBOM_SCAN_STATUS.IN_PROGRESS, akMT('chipStatus.inProgress')],
    [SBOM_SCAN_STATUS.COMPLETED, akMT('chipStatus.completed')],
    [SBOM_SCAN_STATUS.FAILED, akMT('chipStatus.failed')],
  ])('shows the chip for scan status %s', (status, label) => {
    renderWithProviders(<SbomScanStatus file={buildSbomFile({ status })} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});

describe('SbomComponentStatus', () => {
  it('shows the secure chip for a component with no vulnerabilities', () => {
    const component = buildSbomComponent({ vulnerabilitiesCount: 0, type: 'library' });

    renderWithProviders(<SbomComponentStatus component={component} />);

    expect(screen.getByText(akMT('chipStatus.secure')).closest('[data-slot=chip]')).toHaveAttribute(
      'data-color',
      'success'
    );

    expect(screen.queryByText(akMT('chipStatus.outdated'))).not.toBeInTheDocument();
  });

  it('shows the vulnerable chip for a component with vulnerabilities', () => {
    const component = buildSbomComponent({ vulnerabilitiesCount: 3 });

    renderWithProviders(<SbomComponentStatus component={component} />);

    expect(
      screen.getByText(akMT('chipStatus.vulnerable')).closest('[data-slot=chip]')
    ).toHaveAttribute('data-color', 'primary');
  });

  it('shows the unknown chip for a supporting AI artifact', () => {
    const component = buildSbomComponent({ aiArtifactClass: 'tokenizer' });

    renderWithProviders(<SbomComponentStatus component={component} />);

    expect(
      screen.getByText(akMT('chipStatus.unknown')).closest('[data-slot=chip]')
    ).toHaveAttribute('data-color', 'default');
  });

  it('reads an inventory row by its own status', () => {
    const row = buildSbomInventoryComponent({
      status: 'VULNERABLE',
      componentType: 'library',
      version: '1.0.0',
      latestVersion: '1.0.0',
    });

    renderWithProviders(<SbomComponentStatus component={row} />);

    expect(screen.getByText(akMT('chipStatus.vulnerable'))).toBeInTheDocument();
    expect(document.querySelector('[data-test-sbom-component-stale-vuln-icon]')).toBeNull();
  });

  it('shows an outdated chip beside the status when a newer version exists', () => {
    const component = buildSbomComponent({ version: '1.0.0', latestVersion: '2.0.0' });

    renderWithProviders(<SbomComponentStatus component={component} />);

    expect(screen.getByText(akMT('chipStatus.outdated'))).toBeInTheDocument();
  });

  it('shows the stale-vulnerability icon with its tooltip when is_stale_vuln_data is set', async () => {
    const component = buildSbomComponent({ isStaleVulnData: true });

    renderWithProviders(<SbomComponentStatus component={component} />);

    const icon = screen.getByRole('button', { name: akMT('sbomModule.staleVulnDataTooltip') });

    await userEvent.hover(icon);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      akMT('sbomModule.staleVulnDataTooltip')
    );
  });

  it('shows the stale-version icon only when the component is not already outdated', async () => {
    const current = buildSbomComponent({
      isStaleVersionData: true,
      version: '2.0.0',
      latestVersion: '2.0.0',
    });

    const { unmount } = renderWithProviders(<SbomComponentStatus component={current} />);

    const tooltipText = render(
      <TranslationsProvider>
        <AkMessageTranslate id="sbomModule.staleVersionDataTooltip" />
      </TranslationsProvider>
    ).container.textContent;

    await userEvent.hover(hoverTarget('[data-test-sbom-component-stale-version-icon]'));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(tooltipText);

    unmount();

    const outdated = buildSbomComponent({
      isStaleVersionData: true,
      version: '1.0.0',
      latestVersion: '2.0.0',
    });

    renderWithProviders(<SbomComponentStatus component={outdated} />);

    expect(document.querySelector('[data-test-sbom-component-stale-version-icon]')).toBeNull();
  });
});

describe('SbomAppLogo', () => {
  it('draws the project icon first', () => {
    const project = buildSbomProject({ iconUrl: faker.image.url() });

    renderWithProviders(
      <SbomAppLogo project={project} lastFile={{ icon_url: faker.image.url() }} />
    );

    expect(document.querySelector('[data-test-sbom-app-logo]')).toHaveAttribute(
      'src',
      project.iconUrl
    );
  });

  it('falls back to the last file of the app when there is no SBOM project', () => {
    const lastFile = { icon_url: faker.image.url() };

    renderWithProviders(<SbomAppLogo lastFile={lastFile} />);

    expect(document.querySelector('[data-test-sbom-app-logo]')).toHaveAttribute(
      'src',
      lastFile.icon_url
    );
  });

  it('draws the placeholder when there is no icon at all', () => {
    renderWithProviders(<SbomAppLogo />);

    expect(document.querySelector('[data-test-ak-app-icon-placeholder]')).toBeInTheDocument();
  });
});

describe('SbomAppPlatform', () => {
  it('draws the Apple mark for iOS', () => {
    renderWithProviders(<SbomAppPlatform platform={ENUMS.PLATFORM.IOS} />);

    expect(screen.getByRole('img', { name: akMT('iOS') })).toBeInTheDocument();
  });

  it.each([ENUMS.PLATFORM.ANDROID, ENUMS.PLATFORM.WINDOWS, null, undefined, 99])(
    'draws the Android mark for platform %s, as irene does for anything that is not iOS',
    (platform) => {
      renderWithProviders(<SbomAppPlatform platform={platform} />);

      expect(screen.getByRole('img', { name: akMT('android') })).toBeInTheDocument();
    }
  );

  it('marks the square as bordered only when asked', () => {
    const { rerender } = renderWithProviders(
      <SbomAppPlatform platform={ENUMS.PLATFORM.IOS} bordered />
    );

    expect(document.querySelector('[data-test-sbom-app-platform]')).toHaveAttribute(
      'data-bordered',
      'true'
    );

    rerender(<SbomAppPlatform platform={ENUMS.PLATFORM.IOS} />);

    expect(document.querySelector('[data-test-sbom-app-platform]')).toHaveAttribute(
      'data-bordered',
      'false'
    );
  });
});

describe('SbomSummaryHeader', () => {
  it('draws the summary and actions without a toggle when nothing collapses', () => {
    const summary = faker.lorem.words(3);
    const action = faker.lorem.word();

    renderWithProviders(
      <SbomSummaryHeader summary={summary} actions={<button>{action}</button>} />
    );

    expect(screen.getByText(summary)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: action })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: akMT('expand') })).not.toBeInTheDocument();
  });

  it('hides the collapsible summary until the toggle is pressed', async () => {
    const detail = faker.lorem.sentence();

    renderWithProviders(
      <SbomSummaryHeader summary={faker.lorem.words(2)} collapsible={<p>{detail}</p>} />
    );

    expect(screen.queryByText(detail)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: akMT('expand') }));

    expect(screen.getByText(detail)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: akMT('collapse') }));

    expect(screen.queryByText(detail)).not.toBeInTheDocument();
  });
});

describe('SbomSummaryBar', () => {
  it('draws each item with its label and value', () => {
    const [primary, plain] = [faker.lorem.word(), `${faker.lorem.word()}-b`];
    const [primaryValue, plainValue] = [faker.number.int({ max: 99 }), faker.string.numeric(3)];

    renderWithProviders(
      <SbomSummaryBar
        items={[
          {
            iconName: 'material-symbols:apps',
            label: primary,
            value: primaryValue,
            isPrimary: true,
          },
          { iconName: 'material-symbols:apps', label: plain, value: plainValue, hideDivider: true },
        ]}
      />
    );

    const first = hoverTarget(`[data-test-sbom-summary-bar-item="${primary}"]`);
    const second = hoverTarget(`[data-test-sbom-summary-bar-item="${plain}"]`);

    expect(first).toHaveTextContent(`${primary}-${primaryValue}`);
    expect(second).toHaveTextContent(`${plain}-${plainValue}`);
    expect(within(first as HTMLElement).getByRole('separator')).toBeInTheDocument();
    expect(within(second as HTMLElement).queryByRole('separator')).not.toBeInTheDocument();
  });

  it('keeps two items with the same label apart', () => {
    const label = faker.lorem.word();

    renderWithProviders(
      <SbomSummaryBar
        items={[
          { iconName: 'material-symbols:apps', label, value: 1 },
          { iconName: 'material-symbols:apps', label, value: 2 },
        ]}
      />
    );

    expect(document.querySelectorAll(`[data-test-sbom-summary-bar-item="${label}"]`)).toHaveLength(
      2
    );
  });

  it('makes a value a button when it has a click handler', async () => {
    const onValueClick = vi.fn();
    const value = faker.number.int({ min: 1, max: 99 });

    renderWithProviders(
      <SbomSummaryBar
        items={[
          { iconName: 'material-symbols:apps', label: faker.lorem.word(), value, onValueClick },
        ]}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: String(value) }));

    expect(onValueClick).toHaveBeenCalledOnce();
  });

  it('flags a new feature with a named, focusable icon and its tooltip', async () => {
    renderWithProviders(
      <SbomSummaryBar
        items={[
          {
            iconName: 'material-symbols:apps',
            label: faker.lorem.word(),
            value: 1,
            isNewFeature: true,
          },
        ]}
      />
    );

    const icon = screen.getByRole('button', { name: akMT('sbomModule.newFeature') });

    await userEvent.hover(icon);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(akMT('sbomModule.newFeature'));
  });
});

describe('SbomListState', () => {
  const columns = [{ meta: { width: '50%' } }, { meta: { width: '50%' } }, {}];

  it('draws skeleton rows with the given columns while pending', () => {
    const rows = faker.lorem.word();

    renderWithProviders(
      <SbomListState
        isEmpty={false}
        isPending
        emptyTitle={faker.lorem.words(2)}
        illustration={<span>{faker.lorem.word()}</span>}
        skeletonColumns={columns}
        height="300px"
      >
        <p>{rows}</p>
      </SbomListState>
    );

    const skeleton = hoverTarget('[data-test-table-skeleton]') as HTMLElement;

    expect(within(skeleton).getAllByRole('columnheader')).toHaveLength(columns.length);
    expect(within(skeleton).getAllByRole('row')).toHaveLength(9);
    expect(screen.queryByText(rows)).not.toBeInTheDocument();
    expect(hoverTarget('[data-test-sbom-list-state]')).toHaveStyle({ height: '300px' });
    expect(hoverTarget('[data-test-sbom-list-state]')).toHaveAttribute('aria-busy', 'true');
  });

  it('shows the loading illustration at the given height with its text when pending without columns', () => {
    renderWithProviders(
      <SbomListState
        isEmpty={false}
        isPending
        emptyTitle={faker.lorem.words(2)}
        illustration={null}
        loadingIllustrationHeight="200px"
      />
    );

    expect(screen.getByText(`${akMT('loading')}...`)).toBeInTheDocument();
    expect(hoverTarget('[data-test-sbom-list-state-loading-svg]')).toHaveStyle({ height: '200px' });
    expect(document.querySelector('[data-test-table-skeleton]')).toBeNull();
  });

  it('draws a given loading illustration in place of the default one', () => {
    const custom = faker.lorem.word();

    renderWithProviders(
      <SbomListState
        isEmpty={false}
        isPending
        emptyTitle={faker.lorem.words(2)}
        illustration={null}
        loadingIllustration={<span>{custom}</span>}
      />
    );

    expect(screen.getByText(custom)).toBeInTheDocument();
    expect(document.querySelector('[data-test-sbom-list-state-loading-svg]')).toBeNull();
  });

  it('shows the empty illustration and title when empty and not pending', () => {
    const [title, description, art] = [
      faker.lorem.words(2),
      faker.lorem.sentence(),
      faker.lorem.word(),
    ];

    renderWithProviders(
      <SbomListState
        isEmpty
        isPending={false}
        emptyTitle={title}
        emptyDescription={description}
        illustration={<span>{art}</span>}
      />
    );

    expect(screen.getByText(art)).toBeInTheDocument();
    expect(screen.getByText(title)).toBeInTheDocument();
    expect(screen.getByText(description)).toBeInTheDocument();
    expect(hoverTarget('[data-test-sbom-list-state]')).toHaveAttribute('aria-busy', 'false');
  });

  it('leaves the description out when none is given', () => {
    renderWithProviders(
      <SbomListState
        isEmpty
        isPending={false}
        emptyTitle={faker.lorem.words(2)}
        illustration={null}
      />
    );

    expect(document.querySelector('[data-test-sbom-list-state-empty-description]')).toBeNull();
  });

  it('renders its children once loaded and not empty', () => {
    const rows = faker.lorem.word();

    renderWithProviders(
      <SbomListState
        isEmpty={false}
        isPending={false}
        emptyTitle={faker.lorem.words(2)}
        illustration={null}
      >
        <p>{rows}</p>
      </SbomListState>
    );

    expect(screen.getByText(rows)).toBeInTheDocument();
    expect(document.querySelector('[data-test-sbom-list-state]')).toBeNull();
  });
});
