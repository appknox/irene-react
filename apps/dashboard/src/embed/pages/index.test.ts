import { describe, expect, it } from 'vitest';
import { EMBEDDABLE_PAGES, findEmbeddablePage, findPageSkeleton } from '@/embed/pages';

describe('the pages a host may render', () => {
  it('registers the project listing', () => {
    expect(Object.keys(EMBEDDABLE_PAGES)).toContain('ProjectList');
  });

  it('finds a page by the name the host asked for', () => {
    expect(findEmbeddablePage('ProjectList')).toBe(EMBEDDABLE_PAGES.ProjectList);
  });

  it('finds nothing for a name no page is registered under', () => {
    expect(findEmbeddablePage('NoSuchScreen')).toBeUndefined();
  });

  /* A host names the page at runtime, so a name off the prototype must not resolve to a page. */
  it('finds nothing for a name that is a property of every object', () => {
    expect(findEmbeddablePage('constructor')).toBeUndefined();
    expect(findEmbeddablePage('toString')).toBeUndefined();
  });

  it('loads each page on demand rather than on import', () => {
    expect(Object.values(EMBEDDABLE_PAGES).every((page) => '_payload' in page)).toBe(true);
  });
});

describe('what stands in while a page is fetched', () => {
  it('finds nothing for a page that registers no placeholder of its own', () => {
    expect(findPageSkeleton('ProjectList')).toBeUndefined();
  });

  it('finds nothing for a name no page is registered under', () => {
    expect(findPageSkeleton('NoSuchScreen')).toBeUndefined();
  });

  it('finds nothing for a name that is a property of every object', () => {
    expect(findPageSkeleton('toString')).toBeUndefined();
  });
});
