'use strict';

const { signedIn, automation } = require('../../../../config/lib/entity-policy');
const products = require('../controllers/products.server.controller');

module.exports = function (app) {
  products.init();
  app.get('/api/products', signedIn, products.list);
  app.get('/api/products/import', automation, products.import);
  app.get('/api/products/cleanup', automation, products.cleanup);
  app.post('/api/products/cleanup', automation, products.cleanup);
  app.delete('/api/products/delete', automation, products.delete);
};
