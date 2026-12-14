'use strict';

const { accessSync, constants } = require('node:fs');
const path = require('node:path');

function start() {
  const { NODE_ENV: environment, APP_PORT: dockerPort } = process.env;
  if (environment !== 'production' && environment !== 'development') {
    throw new Error('NODE_ENV doit valoir development ou production.');
  }

  const configFile = path.join(__dirname, '..', 'config', 'env', `${environment}.js`);
  try {
    accessSync(configFile, constants.R_OK);
  } catch {
    throw new Error(`Monter un fichier lisible sur ${configFile}.`);
  }

  const config = require('../config/config');
  const port = Number(config.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('La configuration doit définir un port applicatif compris entre 1 et 65535.');
  }
  if (dockerPort && Number(dockerPort) !== port) {
    throw new Error(`APP_PORT (${dockerPort}) doit correspondre au port effectif de Sitourisme (${port}).`);
  }
  const loopbackUri = /^mongodb:\/\/(?:[^/]*@)?(?:localhost|127\.0\.0\.1|\[::1\])(?=[:/?]|$)/i;
  if (loopbackUri.test(config.db)) {
    throw new Error('Le conteneur app doit joindre MongoDB via mongo:27017 ou un hôte externe, et non via localhost.');
  }

  require('../server');
}

try {
  start();
} catch (error) {
  console.error(`Configuration Docker Sitourisme : ${error.message}`);
  process.exitCode = 1;
}
