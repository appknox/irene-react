import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { renderWithProviders } from '@tests/render';

import { DownloadDrawer } from './download-drawer';

const startDownload = vi.hoisted(() => vi.fn());

vi.mock('@/utils/start-download', () => ({ startDownload }));

const renderDrawer = (props: { hasChart?: boolean; getUrl?: () => Promise<string> } = {}) => {
  const getUrl = vi.fn(props.getUrl ?? (() => Promise.resolve('https://luna.test/file')));

  renderWithProviders(
    <DownloadDrawer
      open
      onOpenChange={vi.fn()}
      defaultType={null}
      disabled={false}
      hasChart={props.hasChart}
      getUrl={getUrl}
    />
  );

  return { getUrl };
};

const formatRadio = (type: 'pdf' | 'xlsx' | 'csv') =>
  screen.getByRole('radio', {
    name: new RegExp(`\\(${type}\\)`),
  });

beforeEach(() => startDownload.mockClear());

describe('DownloadDrawer', () => {
  it('lists the PDF first, then Excel and CSV, with Excel picked to start with', () => {
    renderDrawer();

    expect(screen.getAllByRole('radio').map((radio) => radio.dataset.testReportDownloadFormat)).toEqual([
      'pdf',
      'xlsx',
      'csv',
    ]);

    expect(formatRadio('pdf')).toBeEnabled();
    expect(formatRadio('xlsx')).toHaveAttribute('aria-checked', 'true');
    expect(formatRadio('csv')).toHaveAttribute('aria-checked', 'false');
  });

  it('says the PDF holds the table and the chart when the report draws one', () => {
    renderDrawer({ hasChart: true });

    expect(formatRadio('pdf')).toHaveTextContent(akMT('reportModule.view.pdfChartDescription'));
  });

  it('says the PDF holds the table alone when the report has no chart', () => {
    renderDrawer({ hasChart: false });

    expect(formatRadio('pdf')).toHaveTextContent(akMT('reportModule.view.pdfTableDescription'));
  });

  it('lets the PDF be picked, with Download off and saying it is coming soon', async () => {
    const { getUrl } = renderDrawer();

    await userEvent.click(formatRadio('pdf'));

    const download = screen.getByRole('button', { name: akMT('download') });

    expect(formatRadio('pdf')).toHaveAttribute('aria-checked', 'true');
    expect(formatRadio('xlsx')).toHaveAttribute('aria-checked', 'false');
    expect(download).toBeDisabled();

    await userEvent.hover(download.parentElement as HTMLElement);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(akMT('reportModule.view.pdfComingSoon'));
    expect(getUrl).not.toHaveBeenCalled();
  });

  it('downloads the format picked', async () => {
    const { getUrl } = renderDrawer();

    await userEvent.click(formatRadio('pdf'));
    await userEvent.click(formatRadio('csv'));

    expect(formatRadio('csv')).toHaveAttribute('aria-checked', 'true');

    const download = screen.getByRole('button', { name: akMT('download') });

    expect(download).toBeEnabled();

    await userEvent.click(download);

    await waitFor(() => expect(startDownload).toHaveBeenCalledWith('https://luna.test/file'));
    expect(getUrl).toHaveBeenCalledWith('csv');
  });
});
