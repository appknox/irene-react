import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  openThroughHost,
  requestHostNavigation,
  setHostNavigation,
} from '@irene/ember-bridge/host-navigation';

/** A click as a link handler reads it, plain unless told otherwise. */
const click = (over: Partial<Parameters<ReturnType<typeof openThroughHost>>[0]> = {}) => ({
  defaultPrevented: false,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  button: 0,
  preventDefault: vi.fn(),
  ...over,
});

afterEach(() => {
  setHostNavigation(undefined);
});

describe('asking the host to open an address', () => {
  it('asks the host the screen was mounted by', () => {
    const onNavigate = vi.fn();

    setHostNavigation(onNavigate);

    expect(requestHostNavigation('/dashboard/projects')).toBe(true);
    expect(onNavigate).toHaveBeenCalledWith('/dashboard/projects');
  });

  /* Standing alone, there is no host to ask and the caller does the move itself. */
  it('reports that there was nobody to ask where no host handed a way in', () => {
    expect(requestHostNavigation('/dashboard/projects')).toBe(false);
  });

  it('forgets the host once it hands in nothing', () => {
    const onNavigate = vi.fn();

    setHostNavigation(onNavigate);
    setHostNavigation(undefined);

    expect(requestHostNavigation('/dashboard/projects')).toBe(false);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('asks the host that was handed in last', () => {
    const first = vi.fn();
    const second = vi.fn();

    setHostNavigation(first);
    setHostNavigation(second);
    requestHostNavigation('/dashboard/projects');

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('/dashboard/projects');
  });
});

describe('a link to a page this screen does not hold', () => {
  it('hands a plain click to the host instead of loading the document again', () => {
    const onNavigate = vi.fn();
    const event = click();

    setHostNavigation(onNavigate);
    openThroughHost('/dashboard/projects')(event);

    expect(onNavigate).toHaveBeenCalledWith('/dashboard/projects');
    expect(event.preventDefault).toHaveBeenCalled();
  });

  /* With nobody to ask, the anchor is a real link and is followed as one. */
  it('lets the anchor be followed where there is no host', () => {
    const event = click();

    openThroughHost('/dashboard/projects')(event);

    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it.each([
    ['meta', { metaKey: true }],
    ['control', { ctrlKey: true }],
    ['shift', { shiftKey: true }],
    ['alt', { altKey: true }],
  ])('leaves a click with %s held to the browser, which opens its own tab', (_held, over) => {
    const onNavigate = vi.fn();
    const event = click(over);

    setHostNavigation(onNavigate);
    openThroughHost('/dashboard/projects')(event);

    expect(onNavigate).not.toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it('leaves a click of any button but the primary one alone', () => {
    const onNavigate = vi.fn();
    const event = click({ button: 1 });

    setHostNavigation(onNavigate);
    openThroughHost('/dashboard/projects')(event);

    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('leaves a click something else has already handled alone', () => {
    const onNavigate = vi.fn();
    const event = click({ defaultPrevented: true });

    setHostNavigation(onNavigate);
    openThroughHost('/dashboard/projects')(event);

    expect(onNavigate).not.toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
  });
});
