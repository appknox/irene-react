const fs = require('node:fs');
const path = require('node:path');

const express = require('express');
const expressStaticGzip = require('express-static-gzip');
const morgan = require('morgan');

/*
  The list of migrated routes, built from the same source the two apps read in the browser and
  copied in beside this file. Required rather than read as data, so the rule
  that matches a path is written once and not once per runtime.
*/
const { isReactOwned, REACT_OWNED_PATHS } = require('./migrated-routes.cjs');

/* The keys re-served as `/runtimeconfig.js`, which both documents read. */
const ENVs = require('./runtime-config-keys.cjs');

/*
  Both apps are deployed as one bundle behind one origin. The Ember app's
  document is the default, since it still holds every screen that has not been
  migrated; the React app's is served for the paths the list says it has
  taken over.
*/
const staticDir = path.join(__dirname, 'dist');
const REACT_DOCUMENT = path.join(staticDir, 'index.html');
const EMBER_DOCUMENT = path.join(staticDir, 'ember.html');

const PORT = Number(process.env.PORT) || 4200;

/**
 * Builds the configuration both apps read at boot.
 *
 * @returns {string} The configuration as JSON.
 */
function getRuntimeConfig() {
  const content = {};

  for (const env of ENVs) {
    const value = process.env[env];

    if (value) {
      content[env] = value;
    }
  }

  return JSON.stringify(content);
}

const app = express();

// Express advertises itself in X-Powered-By, which names the stack to a scanner.
app.disable('x-powered-by');

app.use(morgan('tiny'));

/*
  A probe against `/` cannot fail: the catch-all answers every path. This one
  reports on what a release actually risks getting wrong — a bundle that did
  not make it into the image.
*/
app.get('/healthz', function (req, res) {
  const missing = [REACT_DOCUMENT, EMBER_DOCUMENT].filter((file) => !fs.existsSync(file));

  if (missing.length > 0) {
    res.status(503).json({ status: 'unhealthy', missing });

    return;
  }

  res.json({ status: 'ok', reactOwnedPaths: REACT_OWNED_PATHS.length });
});

/*
  Never cached. Both documents read this once at boot, so a CDN copy pins every
  later deployment to the environment that copy was taken from. An empty body
  resolves every key to its fallback, which turns off marketplace, product
  guides and analytics without any visible failure, because IRENE_API_HOST
  falls back to the production host and the rest of the app still loads.
*/
app.get('/runtimeconfig.js', function (req, res) {
  res.type('application/javascript');
  res.set('Cache-Control', 'no-store');
  res.send(`var runtimeGlobalConfig=${getRuntimeConfig()};`);
});

/*
  No index, named twice: this middleware resolves a bare directory to its index
  file itself before delegating, and serve-static would do it again. Either one
  left on answers `/` with the React document whatever the list says, so both
  are off and a bare directory falls through to the catch-all.
*/
app.use(expressStaticGzip(staticDir, { index: false, serveStatic: { index: false } }));

/*
  Every path with no file behind it gets one of the two documents, and each
  app's router takes it from there. The Ember app answers anything the list
  does not name, so an unknown URL reaches the app that still has the screen.
  Only ever one of two fixed files, so no request path reaches the disk.
*/
app.use(function (req, res) {
  // lgtm [js/missing-rate-limiting]
  res.sendFile(isReactOwned(req.path) ? REACT_DOCUMENT : EMBER_DOCUMENT);
});

app.listen(PORT, function () {
  process.stdout.write(`server listening on port ${PORT}\n`);
});
