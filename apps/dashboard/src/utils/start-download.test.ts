import { afterEach, describe, expect, it, vi } from 'vitest';
import { startDownload } from './start-download';

describe('startDownload', () => {
  afterEach(() => vi.restoreAllMocks());

  it('clicks a hidden download link with the address, then removes it, without navigating', () => {
    const clicked: HTMLAnchorElement[] = [];

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clicked.push(this);

      expect(document.body.contains(this)).toBe(true);
    });

    startDownload('https://api.example.com/download?cache_key=k', 'report.csv');

    expect(clicked).toHaveLength(1);
    expect(clicked[0].href).toBe('https://api.example.com/download?cache_key=k');
    expect(clicked[0].download).toBe('report.csv');
    expect(clicked[0].rel).toBe('noopener');
    expect(document.querySelector('a[download]')).toBeNull();
  });
});
