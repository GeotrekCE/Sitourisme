'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { merge } = require('lodash');

const environment = process.env.NODE_ENV || 'development';
if (!/^[a-zA-Z0-9_-]+$/.test(environment)) {
  throw new Error('Invalid NODE_ENV value');
}
process.env.NODE_ENV = environment;

const environmentFile = path.join(__dirname, 'env', environment + '.js');
const localFile = path.join(__dirname, 'env', 'local.js');
const config = merge(
  {},
  require('./env/default'),
  fs.existsSync(environmentFile) ? require(environmentFile) : {},
  fs.existsSync(localFile) ? require(localFile) : {}
);

if (process.env.PORT) config.port = Number(process.env.PORT);
if (process.env.MONGO_URL) config.db = process.env.MONGO_URL;
if (process.env.SESSION_SECRET) config.sessionSecret = process.env.SESSION_SECRET;
if (process.env.CLEANUP_TOKEN) config.cleanupToken = process.env.CLEANUP_TOKEN;

module.exports = config;
