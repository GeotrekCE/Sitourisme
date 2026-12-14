'use strict';

const path = require('node:path');

module.exports = {
  directory: path.resolve(
    process.env.PROFILE_UPLOAD_DIR || './var/profile-uploads'
  ),
  urlPrefix: '/modules/users/img/profile/uploads'
};
