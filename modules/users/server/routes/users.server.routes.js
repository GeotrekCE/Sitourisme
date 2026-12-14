'use strict';

const multer = require('multer');
const users = require('../controllers/users.server.controller');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1, fields: 0, parts: 2 }
}).single('file');

function requireUser(req, res, next) {
  if (!req.user)
    return res.status(401).json({ message: 'User is not signed in' });
  next();
}

function parsePicture(req, res, next) {
  upload(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      return res
        .status(400)
        .json({ message: 'Upload one image no larger than 3 MB' });
    }
    return next(error);
  });
}

module.exports = function (app) {
  app.get('/api/users/me', users.me);
  app.put('/api/users', requireUser, users.update);
  app.post('/api/users/password', requireUser, users.changePassword);
  app.delete('/api/users/accounts', requireUser, users.removeOAuthProvider);
  app.post(
    '/api/users/picture',
    requireUser,
    parsePicture,
    users.changeProfilePicture
  );
  app.param('userId', users.userByID);
};
