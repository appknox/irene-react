/*
  Loading a script the React build copied into this app's public directory.

  Loaded with a script tag rather than imported. An import by package name is
  rewritten by this app's build and lands in its own bundle, which every page
  then downloads. An import by URL would avoid that, but `ember-auto-import`
  rejects a dynamic relative import outright without Embroider. A tag is
  invisible to the build, so the file is fetched when it is wanted and once.
*/

/** The URL prefix the React build's files are served from, this app's own origin. */
export const EMBED_ASSET_BASE = '/assets/embed';

export interface EmbedScriptOptions {
  /** The global the script assigns to, which is what it resolves to. */
  publishedAs: string;

  /** Whether it is an ES module. The embed bundle is; this one is not. */
  isModule?: boolean;
}

/* One request per file, however many callers ask for it. Successes only: a
   failure is dropped so the next caller asks again, rather than inheriting a
   rejection from a request that failed for a reason that has since passed. */
const requestByUrl = new Map<string, Promise<unknown>>();

/**
 * Reads what a loaded script published on the global object.
 *
 * @param publishedAs - The name the script assigns to.
 * @returns What it published, or nothing where it has not loaded.
 */
function readPublishedValue(publishedAs: string): unknown {
  return (globalThis as Record<string, unknown>)[publishedAs];
}

/**
 * Fetches one of those scripts and resolves to what it published.
 *
 * @param url - Where the script is served from.
 * @param options - What it publishes, and how it is loaded.
 * @returns What the script published.
 */
export function loadEmbedScript<T>(
  url: string,
  options: EmbedScriptOptions
): Promise<T> {
  /*
    Already on the page: another entry point loaded it, or a test stood it up.
    Read before the cache, because the cache holds what the script published
    when it first loaded, and the global is what it publishes now.
  */
  const publishedValue = readPublishedValue(options.publishedAs);

  if (publishedValue) {
    return Promise.resolve(publishedValue as T);
  }

  const existingRequest = requestByUrl.get(url) as Promise<T> | undefined;

  /* Compared rather than coerced: a promise is always truthy, which reads as a missing await. */
  if (existingRequest !== undefined) {
    return existingRequest;
  }

  const request = new Promise<T>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;

    if (options.isModule) {
      script.type = 'module';
    }

    script.addEventListener('load', () => {
      const publishedValue = readPublishedValue(options.publishedAs);

      if (publishedValue) {
        resolve(publishedValue as T);
      } else {
        reject(new Error(`${url} loaded but published nothing`));
      }
    });

    script.addEventListener('error', () =>
      reject(new Error(`${url} could not be loaded`))
    );

    document.head.append(script);
  });

  requestByUrl.set(url, request);

  request.catch(() => requestByUrl.delete(url));

  return request;
}
