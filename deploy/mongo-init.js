/* global db */
'use strict';

const databaseName = process.env.MONGO_DB;

db.getSiblingDB(databaseName).createUser({
  user: process.env.MONGO_APP_USERNAME,
  pwd: process.env.MONGO_APP_PASSWORD,
  roles: [{ role: 'readWrite', db: databaseName }]
});
