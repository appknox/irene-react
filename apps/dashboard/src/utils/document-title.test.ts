import { describe, expect, it } from 'vitest';
import { joinDocumentTitle, TITLE_SEPARATOR } from './document-title';

describe('joinDocumentTitle', () => {
  it('names a page from itself outwards to the product', () => {
    expect(joinDocumentTitle('Trackers', 'App Details', 'Appknox')).toBe(
      `Trackers${TITLE_SEPARATOR}App Details${TITLE_SEPARATOR}Appknox`
    );
  });

  it('leaves out a segment that names nothing', () => {
    expect(joinDocumentTitle('Trackers', undefined, '', 'Appknox')).toBe(
      `Trackers${TITLE_SEPARATOR}Appknox`
    );
  });
});
