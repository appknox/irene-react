import { faker } from '@faker-js/faker';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@tests/render';

import { RaspStatTile, RaspStatTiles } from './rasp-stat-tile';

describe('RaspStatTile', () => {
  it('shows what it counts, the figure and its footnote', () => {
    const label = faker.lorem.words(2);
    const value = String(faker.number.int());
    const footnote = faker.lorem.sentence();

    renderWithProviders(
      <RaspStatTiles>
        <RaspStatTile label={label} value={value} footnote={footnote} />
      </RaspStatTiles>
    );

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(document.querySelector('[data-test-rasp-stat-tile-value]')).toHaveTextContent(value);
    expect(screen.getByText(footnote)).toBeInTheDocument();
  });

  it('stands a placeholder in for the figure while it is read', () => {
    renderWithProviders(<RaspStatTile label="Detections" value="12" isLoading />);

    expect(document.querySelector('[data-test-rasp-stat-tile-value]')).not.toBeInTheDocument();
    expect(document.querySelector('[data-slot="skeleton"]')).toBeInTheDocument();
    expect(document.querySelector('[data-test-rasp-stat-tile-footnote]')).not.toBeInTheDocument();
  });
});
