import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { renderWithProviders } from '@tests/render';

import { DownloadDrawer } from './download-drawer';

const startDownload = vi.hoisted(() => vi.fn());

vi.mock('@/utils/start-download', () => ({ startDownload }));

const renderDrawer = (props: { getUrl?: () => Promise<string> } = {}) => {
  const getUrl = vi.fn(props.getUrl ?? (() => Promise.resolve('https://luna.test/file')));

  renderWithProviders(
    <DownloadDrawer
      open
      onOpenChange={vi.fn()}
      defaultType={null}
      disabled={false}
      getUrl={getUrl}
    />
  );

  return { getUrl };
};

const formatRadio = (type: 'xlsx' | 'csv') =>
  screen.getByRole('radio', {
    name: new RegExp(`\\(${type}\\)`),
  });

beforeEach(() => startDownload.mockClear());

describe('DownloadDrawer', () => {
  it('lists Excel and CSV, with Excel picked to start with, and no PDF', () => {
    renderDrawer();

    expect(
      screen.getAllByRole('radio').map((radio) => radio.dataset.testReportDownloadFormat)
    ).toEqual(['xlsx', 'csv']);

    expect(formatRadio('xlsx')).toHaveAttribute('aria-checked', 'true');
    expect(formatRadio('csv')).toHaveAttribute('aria-checked', 'false');
  });

  it('downloads the format picked', async () => {
    const { getUrl } = renderDrawer();

    await userEvent.click(formatRadio('csv'));

    expect(formatRadio('csv')).toHaveAttribute('aria-checked', 'true');

    const download = screen.getByRole('button', { name: akMT('download') });

    expect(download).toBeEnabled();

    await userEvent.click(download);

    await waitFor(() => expect(startDownload).toHaveBeenCalledWith('https://luna.test/file'));
    expect(getUrl).toHaveBeenCalledWith('csv');
  });
});
