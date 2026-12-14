'use strict';

const { randomBytes } = require('node:crypto');
const path = require('node:path');
const compression = require('compression');
const { MongoStore } = require('connect-mongo');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const morgan = require('morgan');
const config = require('../config');
const { directory: profileUploads, urlPrefix: profilePath } = require(
  '../../modules/users/server/config/profile-uploads'
);

const root = path.resolve(__dirname, '../..');
const frontend = path.join(root, 'frontend/dist/sitourisme/browser');

function init(connection) {
  const app = express();
  const production = process.env.NODE_ENV === 'production';
  if (production && !config.sessionSecret) {
    throw new Error('Set SESSION_SECRET or config.sessionSecret for production');
  }
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);
  app.disable('x-powered-by');
  app.set('query parser', 'extended');
  app.use(
    helmet({
      strictTransportSecurity: production,
      contentSecurityPolicy: {
        directives: {
          styleSrc: ["'self'", "'unsafe-inline'"],
          upgradeInsecureRequests: production ? [] : null
        }
      }
    }),
    compression()
  );
  if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

  app.use(express.static(frontend, { index: false }));
  app.use(express.static(path.join(root, 'public')));
  app.use(
    profilePath,
    express.static(profileUploads),
    express.static(path.join(root, 'modules/users/client/img/profile/uploads'))
  );

  app.use(
    '/api',
    express.urlencoded({ extended: true }),
    express.json()
  );
  app.use(
    session({
      secret: config.sessionSecret || randomBytes(32).toString('hex'),
      saveUninitialized: false,
      resave: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.secure || config.sessionCookieSecure || false
      },
      store: MongoStore.create({
        client: connection.getClient(),
        collectionName: config.sessionCollection
      })
    })
  );
  require('../../modules/users/server/config/users.server.config')(app);
  require('../../modules/users/server/routes/auth.server.routes')(app);
  require('../../modules/users/server/routes/users.server.routes')(app);
  require('../../modules/events/server/routes/events.server.routes')(app);
  require('../../modules/products/server/routes/products.server.routes')(app);

  app.use('/api', (req, res) => {
    res.status(404).json({ message: 'API route not found' });
  });
  app.get('/fix-error', (req, res) => res.json({ fix: true }));
  app.get('/not-found', (req, res) => res.status(404).send('Page introuvable'));
  app.get('/server-error', (req, res) => res.status(500).send('Erreur serveur'));
  app.get('/{*path}', (req, res, next) => {
    if (path.extname(req.path) || !req.accepts('html')) return next();
    res.sendFile(path.join(frontend, 'index.html'), { cacheControl: false }, err => {
      if (!err) return;
      if (err.code === 'ENOENT') {
        return res.status(503).send('Build Angular absent. Lancez npm run build.');
      }
      next(err);
    });
  });
  app.use((req, res) => res.status(404).send('Page introuvable'));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    const status = err.status >= 400 && err.status < 500 ? err.status : 500;
    if (status >= 500) console.error(err);
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      return res.status(status).json({ message: status === 500 ? 'Erreur serveur' : err.message });
    }
    res.status(status).send(status === 500 ? 'Erreur serveur' : 'Requête invalide');
  });

  return app;
}

module.exports = { init };
