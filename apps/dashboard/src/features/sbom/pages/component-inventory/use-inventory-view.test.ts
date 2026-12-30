import { faker } from '@faker-js/faker';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { InventoryParams } from '@/features/sbom/utils/list-params';

import { useInventoryView } from './use-inventory-view';

const buildParams = (overrides: Partial<InventoryParams> = {}): InventoryParams => ({
  query: faker.commerce.productName(),
  componentType: '',
  limit: 50,
  offset: 0,
  ...overrides,
});

const openView = (params: InventoryParams) => {
  const onParamsChange = vi.fn();
  const { result } = renderHook(() => useInventoryView(params, onParamsChange));

  return { result, onParamsChange };
};

describe('the view of the SBOM component inventory', () => {
  it('keeps a type chosen in the same tick as a key is pressed', () => {
    const text = faker.commerce.productName();
    const { result, onParamsChange } = openView(buildParams());

    act(() => {
      result.current.change({ componentType: 'library', offset: 0 });
      result.current.setText(text);
    });

    expect(onParamsChange).toHaveBeenCalledTimes(1);
    expect(result.current.asked.componentType).toBe('library');
    expect(result.current.text).toBe(text);
  });

  it('keeps a key pressed in the same tick as a type is chosen, and still asks for it', () => {
    const text = faker.lorem.words(4);
    const { result } = openView(buildParams());

    act(() => {
      result.current.setText(text);
      result.current.change({ componentType: 'library', offset: 0 });
    });

    expect(result.current.text).toBe(text);
    expect(result.current.isTyping).toBe(true);
    expect(result.current.asked.componentType).toBe('library');
  });
});
