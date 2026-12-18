import { faker } from '@faker-js/faker';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { renderWithProviders } from '@tests/render';

import { RaspSeverityChip, RaspStatusChip, RaspTag, type RaspStatus } from './rasp-status-chip';

const chip = (selector: string) => document.querySelector(selector);

describe('RaspStatusChip', () => {
  it.each<[RaspStatus, string, string]>([
    ['ok', 'bg-success-surface', 'bg-success'],
    ['blocked', 'bg-danger-surface', 'bg-danger'],
    ['warned', 'bg-warning-surface', 'bg-warning'],
    ['closed', 'bg-divider', 'bg-neutral-800'],
    ['monitoring', 'bg-info-surface', 'bg-info'],
    ['off', 'bg-divider', 'bg-neutral-500'],
  ])('draws %s on its own surface and dot', (status, surface, dot) => {
    const label = faker.lorem.word();

    renderWithProviders(<RaspStatusChip status={status} label={label} />);

    const drawn = chip(`[data-test-rasp-status-chip="${status}"]`);

    expect(drawn).toHaveTextContent(label);
    expect(drawn).toHaveClass(surface);
    expect(drawn?.querySelector('[aria-hidden]')).toHaveClass(dot);
  });

  it('keeps Monitoring apart from Blocked, Warned and Closed', () => {
    renderWithProviders(<RaspStatusChip status="monitoring" label="Monitoring" />);

    expect(chip('[data-test-rasp-status-chip="monitoring"]')).not.toHaveClass(
      'bg-danger-surface',
      'bg-warning-surface'
    );
  });
});

describe('RaspSeverityChip', () => {
  it.each(['critical', 'high', 'medium', 'low', 'info'] as const)(
    'names %s in the account language, dotted in its severity colour',
    (severity) => {
      renderWithProviders(<RaspSeverityChip severity={severity.toUpperCase()} />);

      expect(screen.getByText(akMT(`rasp.common.severity.${severity}`))).toBeInTheDocument();

      expect(chip(`[data-test-rasp-severity-chip="${severity}"] [aria-hidden]`)).toHaveClass(
        `bg-severity-${severity === 'info' ? 'untested' : severity}`
      );
    }
  );

  it('reads a severity the theme does not colour as the API spelled it', () => {
    renderWithProviders(<RaspSeverityChip severity="Unrated" />);

    expect(screen.getByText('Unrated')).toBeInTheDocument();

    expect(chip('[data-test-rasp-severity-chip="unrated"] [aria-hidden]')).toHaveClass(
      'bg-neutral-500'
    );
  });
});

describe('RaspTag', () => {
  it('reads its label', () => {
    renderWithProviders(<RaspTag label="android" />);

    expect(screen.getByText('android')).toBeInTheDocument();
  });

  it('sets an id in the monospace face', () => {
    renderWithProviders(<RaspTag mono label="v14" />);

    expect(screen.getByText('v14')).toHaveClass('font-mono');
  });
});
