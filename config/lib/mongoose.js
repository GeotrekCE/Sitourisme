'use strict';

const mongoose = require('mongoose');
const config = require('../config');

async function connect() {
  await mongoose.connect(config.db);

  require('../../modules/core/server/models/instanceSync.model');
  require('../../modules/products/server/models/product_log.model');
  require('../../modules/users/server/models/user.server.model');

  return mongoose.connection;
}

module.exports = { connect };
