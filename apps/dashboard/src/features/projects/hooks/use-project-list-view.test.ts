import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { useProjectListView } from '@/features/projects/hooks/use-project-list-view';

const STORAGE_KEY = 'irene:project-view-type';
const LEGACY_STORAGE_KEY = 'projectViewType';

beforeEach(() => window.localStorage.clear());
afterEach(() => window.localStorage.clear());

describe('useProjectListView', () => {
  it('opens on the cards, which is what irene opens on', () => {
    const { result } = renderHook(() => useProjectListView());

    expect(result.current.viewType).toBe('card');
  });

  it('remembers the view that was chosen', () => {
    const { result } = renderHook(() => useProjectListView());

    act(() => result.current.chooseViewType('list'));

    expect(result.current.viewType).toBe('list');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('list');
  });

  it('opens on the stored view next time', () => {
    window.localStorage.setItem(STORAGE_KEY, 'list');

    expect(renderHook(() => useProjectListView()).result.current.viewType).toBe('list');
  });

  it('carries over the view the Ember listing stored', () => {
    window.localStorage.setItem(LEGACY_STORAGE_KEY, 'list');

    expect(renderHook(() => useProjectListView()).result.current.viewType).toBe('list');
  });

  it('writes only its own key, leaving the Ember one as it was', () => {
    window.localStorage.setItem(LEGACY_STORAGE_KEY, 'list');

    const { result } = renderHook(() => useProjectListView());

    act(() => result.current.chooseViewType('card'));

    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('card');
    expect(window.localStorage.getItem(LEGACY_STORAGE_KEY)).toBe('list');
  });

  it('prefers its own key over the Ember one', () => {
    window.localStorage.setItem(STORAGE_KEY, 'card');
    window.localStorage.setItem(LEGACY_STORAGE_KEY, 'list');

    expect(renderHook(() => useProjectListView()).result.current.viewType).toBe('card');
  });

  it('falls back to the cards when the stored view is not one of the two', () => {
    window.localStorage.setItem(STORAGE_KEY, 'tiles');

    expect(renderHook(() => useProjectListView()).result.current.viewType).toBe('card');
  });
});
