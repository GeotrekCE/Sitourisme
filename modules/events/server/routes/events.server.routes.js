'use strict';

const { signedIn, automation } = require('../../../../config/lib/entity-policy');
const events = require('../controllers/events.server.controller');

module.exports = function (app) {
  events.init();
  app.get('/api/events', signedIn, events.list);
  app.get('/api/events/import', automation, events.import);
  app.get('/api/events/cleanup', automation, events.cleanup);
  app.post('/api/events/cleanup', automation, events.cleanup);
  app.delete('/api/events/delete', automation, events.delete);
};
