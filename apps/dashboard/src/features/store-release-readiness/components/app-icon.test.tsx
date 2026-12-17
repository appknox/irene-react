import { faker } from '@faker-js/faker';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AppIcon } from '@/features/store-release-readiness/components/app-icon';
import { renderWithProviders } from '@tests/render';

/** The one element carrying a `data-test-*` attribute, or nothing. */
const element = (name: string) => document.querySelector(`[data-test-${name}]`);

describe('AppIcon', () => {
  it('shows the icon with its text', () => {
    const src = faker.image.url();
    const alt = faker.company.name();

    renderWithProviders(<AppIcon src={src} alt={alt} />);

    expect(screen.getByRole('img', { name: alt })).toHaveAttribute('src', src);
  });

  it('shows the first letter of the name when the icon fails to load', () => {
    const alt = faker.company.name();

    renderWithProviders(<AppIcon src={faker.image.url()} alt={alt} />);

    fireEvent.error(screen.getByRole('img', { name: alt }));

    expect(element('app-logo-fallback')).toHaveTextContent(alt.charAt(0).toUpperCase());
    expect(element('app-logo-img')).toBeNull();
  });

  it('takes the letter from the fallback name over the name, ignoring a trailing "- logo"', () => {
    const fallbackName = `${faker.word.noun()} - logo`;

    renderWithProviders(<AppIcon name={faker.company.name()} fallbackName={fallbackName} />);

    expect(element('app-logo-fallback')).toHaveTextContent(fallbackName.charAt(0).toUpperCase());
  });

  it('shows a question mark for a name with nothing but "- logo"', () => {
    renderWithProviders(<AppIcon name="- logo" />);

    expect(element('app-logo-fallback')).toHaveTextContent('?');
  });

  it('draws an empty image when there is neither an icon nor a name', () => {
    renderWithProviders(<AppIcon />);

    expect(element('app-logo-img')).toBeInTheDocument();
    expect(element('app-logo-fallback')).toBeNull();
  });

  it('shows a placeholder while the app is read', () => {
    renderWithProviders(<AppIcon loading src={faker.image.url()} />);

    expect(element('app-logo-skeleton')).toBeInTheDocument();
    expect(element('app-logo-img')).toBeNull();
  });
});
