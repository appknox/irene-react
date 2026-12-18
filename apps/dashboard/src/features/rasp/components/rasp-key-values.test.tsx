import { faker } from '@faker-js/faker';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@tests/render';

import { RaspKeyValues } from './rasp-key-values';

describe('RaspKeyValues', () => {
  it('names each fact beside its value, in order', () => {
    const rows = [
      { id: 'source', label: 'Source', value: faker.system.fileName() },
      { id: 'mode', label: 'Mode', value: 'Monitor' },
    ];

    renderWithProviders(<RaspKeyValues rows={rows} />);

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(['Source', 'Mode']);

    expect(screen.getAllByRole('definition').map((value) => value.textContent)).toEqual(
      rows.map((row) => row.value)
    );
  });
});
