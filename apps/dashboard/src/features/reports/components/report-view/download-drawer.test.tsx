import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Fragment } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { AkToaster } from '@irene/ui/ak-toaster';

import { renderWithProviders } from '@tests/render';

import { DownloadDrawer } from './download-drawer';

const startDownload = vi.hoisted(() => vi.fn());

vi.mock('@/utils/start-download', () => ({ startDownload }));

const renderDrawer = (props: { getUrl?: () => Promise<string> } = {}) => {
  const getUrl = vi.fn(props.getUrl ?? (() => Promise.resolve('https://luna.test/file')));
  const onOpenChange = vi.fn();

  renderWithProviders(
    <Fragment>
      <DownloadDrawer
        open
        onOpenChange={onOpenChange}
        defaultType={null}
        disabled={false}
        getUrl={getUrl}
      />

      <AkToaster />
    </Fragment>
  );

  return { getUrl, onOpenChange };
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

  it('starts nothing and says so when Luna answers with something other than a web address', async () => {
    const { onOpenChange } = renderDrawer({ getUrl: () => Promise.resolve('javascript:void(0)') });

    await userEvent.click(screen.getByRole('button', { name: akMT('download') }));

    expect(await screen.findByText(akMT('somethingWentWrong'))).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(startDownload).not.toHaveBeenCalled();
  });

  it('says something went wrong when the download link cannot be had', async () => {
    renderDrawer({ getUrl: () => Promise.reject(new Error('offline')) });

    await userEvent.click(screen.getByRole('button', { name: akMT('download') }));

    expect(await screen.findByText(akMT('somethingWentWrong'))).toBeInTheDocument();
    expect(startDownload).not.toHaveBeenCalled();
  });

  it('closes without downloading on Cancel', async () => {
    const { getUrl, onOpenChange } = renderDrawer();

    await userEvent.click(screen.getByRole('button', { name: akMT('cancel') }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(getUrl).not.toHaveBeenCalled();
  });
});
