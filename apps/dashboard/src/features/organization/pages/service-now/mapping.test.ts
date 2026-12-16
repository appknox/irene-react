import { describe, expect, it } from 'vitest';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  availableColumnsFor,
  buildCustomFieldMapping,
  isSafeKey,
  resolveTableName,
  serviceNowTableChoices,
  toColumnChoices,
} from './mapping';

/*
  Both sides of the field mapping become keys of the payload, and both come from
  names the customer's own instance supplies, so each is held to an identifier's
  shape rather than trusted.
*/
describe('which names may be written into the payload', () => {
  it.each(['short_description', 'u_custom_field', '_leading', 'A1', 'risk'])(
    'accepts %s',
    (key) => {
      expect(isSafeKey(key)).toBe(true);
    }
  );

  /* `\w` covers digits, but an identifier may not start with one. */
  it.each(['1column', '0'])('refuses %s, which starts with a digit', (key) => {
    expect(isSafeKey(key)).toBe(false);
  });

  it.each(['u-column', 'a.b', 'a b', 'a/b', 'a[0]', '', 'é'])('refuses %s', (key) => {
    expect(isSafeKey(key)).toBe(false);
  });

  /* These reach the prototype rather than the object, whatever shape they are. */
  it.each(['__proto__', 'constructor', 'prototype'])('refuses %s outright', (key) => {
    expect(isSafeKey(key)).toBe(false);
  });
});

describe('what a connected table is called', () => {
  it('shows a custom table by the name the instance gave it', () => {
    expect(resolveTableName(ENUMS.SERVICE_NOW_TABLE_SELECTION.TABLE_CUSTOM, 'u_findings')).toBe(
      'u_findings'
    );
  });

  it('stands in a name for a custom table that carries none', () => {
    expect(resolveTableName(ENUMS.SERVICE_NOW_TABLE_SELECTION.TABLE_CUSTOM, '')).toBe(
      akMT('serviceNow.customTable')
    );
  });

  it('shows a standard table by the label it was chosen under, whichever way it is sent', () => {
    const chosen = serviceNowTableChoices()[0];

    expect(resolveTableName(Number(chosen?.value), '')).toBe(chosen?.label);
    expect(resolveTableName(String(chosen?.value), '')).toBe(chosen?.label);
  });

  it('shows a table it does not know by what it was sent', () => {
    expect(resolveTableName(99, '')).toBe('99');
  });
});

describe('the columns a table offers', () => {
  it('names each column beside its type', () => {
    expect(
      toColumnChoices([
        { column_label: 'Short description', element: 'short_description', type: 'string' },
      ])
    ).toEqual([
      {
        label: 'Short description (short_description)',
        value: 'short_description',
        type: 'string',
      },
    ]);
  });

  it('leaves out the columns other fields already hold', () => {
    const columns = toColumnChoices([
      { column_label: 'A', element: 'a', type: 'string' },
      { column_label: 'B', element: 'b', type: 'string' },
    ]);

    expect(availableColumnsFor(columns, { risk: 'a' }, 'summary')).toHaveLength(1);
    expect(availableColumnsFor(columns, { risk: 'a' }, 'risk')).toHaveLength(2);
  });
});

describe('the mapping as the server takes it', () => {
  it('keys the pairs by the ServiceNow column', () => {
    expect(buildCustomFieldMapping({ risk: 'u_risk', summary: 'short_description' })).toEqual({
      u_risk: 'risk',
      short_description: 'summary',
    });
  });

  it('drops a field nothing was chosen for', () => {
    expect(buildCustomFieldMapping({ risk: undefined })).toEqual({});
  });

  it('drops a pair either side of which is not a name that may be written', () => {
    expect(buildCustomFieldMapping({ risk: '__proto__', __proto__: 'u_risk' })).toEqual({});
  });
});
