'use strict';

module.exports = {
  ...require('./users/users.authentication.server.controller'),
  ...require('./users/users.authorization.server.controller'),
  ...require('./users/users.profile.server.controller')
};
