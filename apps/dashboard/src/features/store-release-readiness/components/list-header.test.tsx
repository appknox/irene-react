import { faker } from '@faker-js/faker';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { FilterSelect } from '@/features/store-release-readiness/components/list-header';

describe('FilterSelect', () => {
  it('reads as the first option when the value is not one of them', () => {
    const options = [
      { label: faker.lorem.word(), value: 0 },
      { label: faker.lorem.word(), value: 1 },
    ];

    render(
      <FilterSelect
        title={faker.lorem.word()}
        options={options}
        value={faker.number.int({ min: 50, max: 99 })}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByRole('combobox')).toHaveTextContent(options[0].label);
  });
});
