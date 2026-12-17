import { faker } from '@faker-js/faker';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StatusPanel } from '@/features/store-release-readiness/components/status-panel';
import { renderWithProviders } from '@tests/render';

describe('StatusPanel', () => {
  it('shows its illustration, heading and description', () => {
    const heading = faker.lorem.words(3);
    const description = faker.lorem.sentence();

    renderWithProviders(
      <StatusPanel
        heading={heading}
        description={description}
        illustration={<svg data-test-illustration />}
      />
    );

    expect(screen.getByText(heading)).toHaveAttribute(
      'data-test-store-release-readiness-status-heading'
    );

    expect(screen.getByText(description)).toBeInTheDocument();
    expect(document.querySelector('[data-test-illustration]')).toBeInTheDocument();

    expect(document.querySelector('[data-test-store-release-readiness-status]')).toHaveClass(
      'bg-background'
    );
  });

  it('draws on the surface it sits in when asked', () => {
    renderWithProviders(
      <StatusPanel
        heading={faker.lorem.words(3)}
        description={faker.lorem.sentence()}
        illustration={<svg />}
        transparentBackground
      />
    );

    expect(document.querySelector('[data-test-store-release-readiness-status]')).toHaveClass(
      'bg-transparent'
    );
  });
});
