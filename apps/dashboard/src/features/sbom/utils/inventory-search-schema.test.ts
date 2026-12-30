import { describe, expect, it } from 'vitest';
import { inventorySearchSchema } from './inventory-search-schema';

describe('inventorySearchSchema', () => {
  it('fills in nothing an address leaves out', () => {
    expect(inventorySearchSchema.parse({})).toEqual({});
  });

  it.each([
    ['digits', 1234, '1234'],
    ['true', true, 'true'],
    ['spaces', '   ', '   '],
  ])('reads a query of %s as text', (_, value, text) => {
    expect(inventorySearchSchema.parse({ component_query: value }).component_query).toBe(text);
  });

  it('reads the page and its size as numbers, and drops what is not one', () => {
    expect(
      inventorySearchSchema.parse({ component_limit: '25', component_offset: 'next' })
    ).toEqual({ component_limit: 25, component_offset: undefined });
  });

  it('keeps a type it does not know, and drops one that is not text', () => {
    expect(inventorySearchSchema.parse({ component_type: 'firmware' }).component_type).toBe(
      'firmware'
    );

    expect(
      inventorySearchSchema.parse({ component_type: ['file'] }).component_type
    ).toBeUndefined();
  });
});
