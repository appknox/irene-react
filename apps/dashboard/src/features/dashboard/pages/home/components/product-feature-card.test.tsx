import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import RaspCover from '@irene/ui/svgs/rasp-bg-img.svg?url';
import RaspIndicator from '@irene/ui/svgs/rasp-indicator.svg?react';
import SecurityCover from '@irene/ui/svgs/security-bg-img.svg?url';
import SecurityIndicator from '@irene/ui/svgs/security-indicator.svg?react';

import { renderWithProviders, renderWithRouterContext } from '@tests/render';

import { ProductFeatureCard } from './product-feature-card';

/** The card for a product served separately, which is the only kind that links out. */
const renderSeparatelyServedCard = (opensInNewTab?: boolean) =>
  renderWithProviders(
    <ProductFeatureCard
      title="Security"
      description="Findings across the estate"
      destination={{ kind: 'app', href: '/security/projects' }}
      cover={SecurityCover}
      indicator={SecurityIndicator}
      opensInNewTab={opensInNewTab}
    />
  );

/** A routed product's card, with or without the badge a recently launched product carries. */
const renderRoutedCard = (isNew?: boolean) =>
  renderWithRouterContext(
    <ProductFeatureCard
      title="RASP"
      description="Protect apps at runtime"
      destination={{ kind: 'route', to: '/dashboard/rasp' }}
      cover={RaspCover}
      indicator={RaspIndicator}
      isNew={isNew}
    />
  );

describe('ProductFeatureCard', () => {
  it('renders the link without target or rel when opensInNewTab is unset', () => {
    renderSeparatelyServedCard();

    const link = screen.getByRole('link', { name: akMT('takeMeToDashboard') });

    expect(link).toHaveAttribute('href', '/security/projects');
    expect(link).not.toHaveAttribute('target');
    expect(link).not.toHaveAttribute('rel');
  });

  it('renders the link with target _blank and rel noopener noreferrer when opensInNewTab is true', () => {
    renderSeparatelyServedCard(true);

    const link = screen.getByRole('link', { name: akMT('takeMeToDashboard') });

    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders a New badge on the cover when isNew is true', async () => {
    renderRoutedCard(true);

    expect(await screen.findByText(akMT('new'))).toBeInTheDocument();
  });

  it('renders no New badge when isNew is unset', async () => {
    renderRoutedCard();

    await screen.findByRole('link', { name: akMT('takeMeToDashboard') });

    expect(screen.queryByText(akMT('new'))).not.toBeInTheDocument();
  });
});
