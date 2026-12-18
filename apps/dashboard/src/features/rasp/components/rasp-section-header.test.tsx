import { faker } from '@faker-js/faker';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { renderWithProviders } from '@tests/render';

import { RaspSectionHeader } from './rasp-section-header';

describe('RaspSectionHeader', () => {
  it('names the page in its one h1, with the subtitle under it', () => {
    const title = faker.lorem.word();
    const subtitle = faker.lorem.sentence();

    renderWithProviders(<RaspSectionHeader title={title} subtitle={subtitle} />);

    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText(subtitle)).toBeInTheDocument();
  });

  it('shows no freshness, trail or actions on a section that has none', () => {
    renderWithProviders(<RaspSectionHeader title={faker.lorem.word()} />);

    expect(document.querySelector('[data-test-rasp-freshness]')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).not.toBeInTheDocument();
    expect(document.querySelector('[data-test-rasp-section-subtitle]')).not.toBeInTheDocument();
  });

  it('shows the freshness of a data section beside its actions', () => {
    const action = faker.lorem.word();

    renderWithProviders(
      <RaspSectionHeader
        title={faker.lorem.word()}
        freshness={{ updatedAt: Date.now(), isRefreshing: false, onRefresh: vi.fn() }}
        actions={<button type="button">{action}</button>}
      />
    );

    expect(screen.getByText(akMT('rasp.common.live'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: action })).toBeInTheDocument();
  });

  it('puts the trail above the title, the last step being where the reader is', () => {
    const app = faker.lorem.word();

    renderWithProviders(
      <RaspSectionHeader
        title={app}
        breadcrumbs={[{ title: 'Apps', link: <a href="/apps">Apps</a> }, { title: app }]}
        meta={<span>android</span>}
      />
    );

    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });

    expect(within(trail).getByRole('link', { name: 'Apps' })).toBeInTheDocument();
    expect(within(trail).getByText(app)).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('android')).toBeInTheDocument();
  });
});
