import { faker } from '@faker-js/faker';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@tests/render';

import { RaspPanel, RaspPanelBody } from './rasp-panel';

describe('RaspPanel', () => {
  it('heads its body with its title, note and actions', () => {
    const title = faker.lorem.words(2);
    const note = faker.lorem.sentence();
    const body = faker.lorem.sentence();

    renderWithProviders(
      <RaspPanel title={title} note={note} actions={<button type="button">Next</button>}>
        <RaspPanelBody>{body}</RaspPanelBody>
      </RaspPanel>
    );

    expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
    expect(screen.getByText(note)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    expect(screen.getByText(body)).toBeInTheDocument();
  });

  it('draws no note and no actions when it has none', () => {
    renderWithProviders(<RaspPanel title="Apps">rows</RaspPanel>);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('rows')).toBeInTheDocument();
  });
});
