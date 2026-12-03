import { describe, expect, it } from 'vitest';
import { emberProxy } from './proxy.ts';

/** Stands in for the request the dev server hands the bypass. */
function request(url: string, accept = 'text/html') {
  return { url, headers: { accept } } as Parameters<
    NonNullable<ReturnType<typeof emberProxy>['/']['bypass']>
  >[0];
}

/** Runs the catch-all's bypass, which decides where one request goes. */
function routeOf(url: string, accept?: string) {
  const bypass = emberProxy()['/']?.bypass;

  return bypass?.(request(url, accept), {} as never, {} as never);
}

describe('emberProxy', () => {
  it('forwards the assets no React route will ever claim', () => {
    const forwarded = Object.keys(emberProxy());

    expect(forwarded).toEqual(
      expect.arrayContaining(['/assets', '/fonts', '/images', '/ak-icons.json'])
    );
  });

  it('forwards the live-reload channel, so a save still reloads the page', () => {
    const forwarded = Object.keys(emberProxy());

    expect(forwarded).toEqual(expect.arrayContaining(['/ember-cli-live-reload.js', '/_lr']));
  });

  it('sends every asset path to the Ember app’s own dev server', () => {
    for (const [path, options] of Object.entries(emberProxy())) {
      if (path !== '/') {
        expect(options).toStrictEqual({ target: 'http://localhost:4210', ws: true });
      }
    }
  });

  /*
    The dev server's own hot-reload channel upgrades on this path. Forwarding
    the upgrade would leave this app without one.
  */
  it('claims no websocket on the catch-all', () => {
    expect(emberProxy()['/']).toEqual(expect.objectContaining({ target: 'http://localhost:4210' }));

    expect(emberProxy()['/']).not.toHaveProperty('ws');
  });
});

describe('the catch-all bypass', () => {
  /* Nothing is returned when the request is to be forwarded. */
  it('forwards a page the Ember app still owns', () => {
    expect(routeOf('/dashboard/projects')).toBeUndefined();
  });

  it('forwards a page neither app was asked about', () => {
    expect(routeOf('/nothing/here')).toBeUndefined();
  });

  /*
    Only a page request is the list's to route. A file request is answered by
    whichever dev server holds the file, and this one holds its module graph.
  */
  it('answers the dev server’s own requests here', () => {
    expect(routeOf('/@vite/client', '*/*')).toBe('/@vite/client');
    expect(routeOf('/src/main.tsx', '*/*')).toBe('/src/main.tsx');

    expect(routeOf('/node_modules/.vite/deps/react.js', '*/*')).toBe(
      '/node_modules/.vite/deps/react.js'
    );
  });

  it('answers a file request with no Accept header here', () => {
    expect(routeOf('/runtimeconfig.js', '')).toBe('/runtimeconfig.js');
  });

  it('reads the path without its query, so a page is routed the same either way', () => {
    expect(routeOf('/dashboard/projects?page=2')).toBeUndefined();
  });

  /* Both are the dev server's to fill in; neither should reach the Ember app. */
  it('reads a request with no url as the root', () => {
    const bypass = emberProxy()['/']?.bypass;

    const routed = bypass?.(
      { headers: { accept: 'text/html' } } as never,
      {} as never,
      {} as never
    );

    expect(routed).toBeUndefined();
  });

  it('answers a request with no Accept header here', () => {
    const bypass = emberProxy()['/']?.bypass;

    expect(bypass?.({ url: '/world.json', headers: {} } as never, {} as never, {} as never)).toBe(
      '/world.json'
    );
  });
});
